/* SeparaLab 360° · Simulador de transformação das fases (seção 39): play, pausa, passo a passo, repetir.
   Cada quadro é recalculado pelo motor (classificar), nunca desenhado à mão. */
import { $, $$, esc, fmt, P, registrar, pontuar, aviso, reduzMov, questao } from "./util.js?v=20261225w";
import { classificar, tempo, nomeEstado } from "./motor.js?v=20261225w";
import { MAT } from "./materiais.js?v=20261225w";
import { criarVisor, descreverFase } from "./desenho.js?v=20261225w";

/* var: T (°C) ou repouso (s). quadros: valores da variável. */
const CENAS = [
  { id: "gelo", nome: "Gelo aquecido até ferver (béquer aberto)", itens: [["gelo", 45], ["agua", 5]], var: "T", de: -20, ate: 110, passo: 5, extra: {},
    q: { q: "Por que a temperatura “para” em 0 °C e em 100 °C?", ops: ["A energia é usada na mudança de estado, não para aquecer", "O termômetro trava", "A água fica pura", "Acaba o gás"], c: 0, exp: "Nos patamares, o calor latente rompe as interações entre as partículas." } },
  { id: "kno3", nome: "Nitrato de potássio em excesso: aquecer e depois resfriar", itens: [["agua", 100], ["kno3", 80]], var: "T", de: 20, ate: 80, passo: 5, volta: true, extra: {},
    q: { q: "O que acontece ao resfriar a solução de 80 °C para 20 °C?", ops: ["O excesso de KNO₃ cristaliza de novo: reaparece a fase sólida", "Nada muda", "A água evapora toda", "O KNO₃ reage com a água"], c: 0, exp: "A solubilidade do KNO₃ cai de ~169 g para ~32 g/100 g de água: é a base da cristalização." } },
  { id: "oleo-gelo", nome: "Água, gelo e óleo aquecidos de −10 °C a 30 °C", itens: [["agua", 50], ["gelo", 30], ["oleo", 30]], var: "T", de: -10, ate: 30, passo: 2, extra: {},
    q: { q: "Quantas fases há a 0 °C?", ops: ["3: gelo, água e óleo", "2", "1", "4"], c: 0, exp: "A 0 °C o gelo coexiste com a água líquida; o óleo é outra fase. Acima de 0 °C o gelo derrete e ficam 2 fases." } },
  { id: "argila", nome: "Água turva com argila e areia: aguardar a sedimentação", itens: [["agua", 200], ["areia", 30], ["argila", 10]], var: "repouso", quadros: [1, 10, 60, 600, 3600, 21600, 86400, 259200], extra: { agitado: true },
    q: { q: "Por que a areia assenta em segundos e a argila demora horas ou dias?", ops: ["As partículas de argila são muito menores (lei de Stokes: v ∝ r²)", "A argila é mais densa", "A argila dissolve", "A areia é magnética"], c: 0, exp: "Com raio 100 vezes menor, a velocidade cai 10.000 vezes. Coagulantes ou centrífuga aceleram." } },
  { id: "salmoura", nome: "Água com sal resfriada de 20 °C a −25 °C", itens: [["agua", 100], ["sal", 10]], var: "T", de: 20, ate: -25, passo: -2.5, extra: {},
    q: { q: "Por que a água salgada não congela a 0 °C?", ops: ["O soluto abaixa a temperatura de congelamento (crioscopia)", "O sal aquece a água", "A água salgada não congela nunca", "O sal é um gás"], c: 0, exp: "ΔTc = i·Kc·b ≈ 2 × 1,86 × 1,71 ≈ 6,4 °C: começa a congelar perto de −6 °C e, como o gelo sai puro, a salmoura restante concentra." } },
  { id: "emulsao", nome: "Água e óleo agitados: aguardar a separação", itens: [["agua", 100], ["oleo", 50]], var: "repouso", quadros: [1, 30, 120, 300, 600, 1200, 3600], extra: { agitado: true },
    q: { q: "Logo depois de agitar, quantas fases há?", ops: ["Duas: gotas de óleo continuam sendo a fase óleo (emulsão temporária)", "Uma, porque ficou tudo misturado", "Três", "Nenhuma"], c: 0, exp: "Gotas separadas de uma mesma substância pertencem à mesma fase. Em repouso elas se juntam, e o funil de separação pode ser usado." } }
];

function quadros(c){
  if (c.quadros) return c.quadros;
  const ida = []; for (let v = c.de; c.passo > 0 ? v <= c.ate + 1e-9 : v >= c.ate - 1e-9; v += c.passo) ida.push(+v.toFixed(2));
  return c.volta ? [...ida, ...ida.slice(0, -1).reverse()] : ida;
}
const cfgDe = (c, v) => ({ itens: c.itens.map(([mat, massa]) => ({ mat, massa })), T: c.var === "T" ? v : 25, repouso: c.var === "repouso" ? v : 600, agitado: false, P: 1, ...c.extra });
const rotulo = (c, v) => c.var === "T" ? `${fmt(v, 1)} °C` : `repouso de ${tempo(v)}`;
const assinatura = r => r.fases.map(f => f.nome + "|" + f.estado).join(";");

export function montar(el, [ini]){
  let cena = CENAS.find(c => c.id === ini) || CENAS[0], fr = [], i = 0, play = false, tmr = 0, visor = null, log = [];
  el.innerHTML = `<h1>🎞️ Transformação das fases</h1><p class="lead">Escolha um sistema, aperte ▶ e veja as fases aparecerem, mudarem e sumirem. Cada quadro é recalculado pelo motor do SeparaLab.</p>
    <div class="chips" id="tfC" role="group" aria-label="Sistemas">${CENAS.map(c => `<button type="button" class="chip" data-c="${c.id}">${esc(c.nome)}</button>`).join("")}</div>
    <div class="duas"><div><div id="tfV"></div><div class="linha" style="margin-top:.5rem"><button type="button" class="bt pri" id="tfPlay">▶ Reproduzir</button><button type="button" class="bt" id="tfAnt" aria-label="Quadro anterior">⏮</button><button type="button" class="bt" id="tfProx" aria-label="Próximo quadro">⏭</button><button type="button" class="bt" id="tfRe">↺ Repetir</button><button type="button" class="bt mini" id="tfPart" aria-pressed="false">⚛️ Moléculas em 3D</button></div>
      <input type="range" id="tfR" min="0" value="0" style="width:100%" aria-label="Linha do tempo"></div>
      <div><p class="lead" id="tfAgora" aria-live="polite"></p><div id="tfResumo"></div><h3>Registro das mudanças</h3><ol id="tfLog" class="registro"></ol></div></div>
    <section class="painel"><h2 style="margin-top:0">🤔 Para pensar</h2><div id="tfQ"></div></section>`;
  visor = criarVisor($("#tfV", el), { altura: 300 });
  const mostrar = () => {
    const v = fr[i], r = classificar(cfgDe(cena, v)), tend = cena.var !== "T" ? 0 : Math.sign((fr[i + 1] ?? v) - (fr[i - 1] ?? v)) || Math.sign(v - (fr[i - 1] ?? v)); visor.atualizar(r, cena.var === "T" ? { T: v, tend } : {}); $("#tfR", el).value = i;
    $("#tfAgora", el).innerHTML = `<b>${rotulo(cena, v)}</b>${tend > 0 ? ' <span class="b3d-sobe">▲ aquecendo</span>' : tend < 0 ? ' <span class="b3d-desce">▼ resfriando</span>' : ""} · ${esc(r.nome)} · ${r.nFases} fase(s), ${r.nComp} componente(s)`;
    $("#tfResumo", el).innerHTML = `<ul>${r.fases.map((f, j) => `<li>${esc(descreverFase(f, j))}</li>`).join("")}</ul>${r.saiu.length ? `<p class="nota">${r.saiu.map(x => esc(x.motivo)).join("; ")}.</p>` : ""}`;
    const a = assinatura(r);
    if (!log.length || log.at(-1).a !== a) { log.push({ a, c: tend > 0 ? "sobe" : tend < 0 ? "desce" : "", txt: `${rotulo(cena, v)}${tend > 0 ? " (aquecendo)" : tend < 0 ? " (resfriando)" : ""}: ${r.nFases} fase(s): ${r.fases.map(f => f.nome).join(", ")}` }); $("#tfLog", el).innerHTML = log.map(x => `<li class="${x.c}">${esc(x.txt)}</li>`).join(""); }
  };
  const parar = () => { play = false; clearTimeout(tmr); $("#tfPlay", el).textContent = "▶ Reproduzir"; };
  const tocar = () => { if (!play) return; if (i >= fr.length - 1) { parar(); registrar("estados", true, "pratica", "transformacao:" + cena.id); return; } i++; mostrar(); tmr = setTimeout(tocar, reduzMov() ? 1600 : 700); };
  const escolher = c => { parar(); cena = c; fr = quadros(c); i = 0; log = []; $("#tfR", el).max = fr.length - 1; $$("[data-c]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === c.id))); mostrar();
    questao($("#tfQ", el), c.q, { cat: "estados", ref: "transf:" + c.id, aoResponder: ok => ok && pontuar("transformacao:" + c.id, 10, 10) }); };
  $("#tfC", el).onclick = e => { const b = e.target.closest("[data-c]"); if (b) escolher(CENAS.find(c => c.id === b.dataset.c)); };
  $("#tfPlay", el).onclick = () => { if (play) { parar(); return; } if (i >= fr.length - 1) { i = 0; log = []; } play = true; $("#tfPlay", el).textContent = "⏸ Pausar"; tocar(); };
  $("#tfAnt", el).onclick = () => { parar(); if (i > 0) { i--; mostrar(); } };
  $("#tfProx", el).onclick = () => { parar(); if (i < fr.length - 1) { i++; mostrar(); } };
  $("#tfRe", el).onclick = () => { parar(); i = 0; log = []; mostrar(); };
  $("#tfR", el).oninput = e => { parar(); i = +e.target.value; mostrar(); };
  $("#tfPart", el).onclick = e => { const on = !visor.modoParticulas; visor.particulas(on); e.currentTarget.setAttribute("aria-pressed", String(on)); };
  escolher(cena);
  return { desmontar(){ parar(); visor.parar(); } };
}
