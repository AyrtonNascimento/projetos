/* SeparaLab 360° · Destilação simples guiada (20 passos, 5 pontos cada).
   Montagem em 3D com as peças do LABQUIM; simulação térmica de água + NaCl com ebulioscopia. */
import { $, $$, esc, fmt, embaralhar, pontuar, registrar, aviso, marcarTodos, ordenar, questao, t } from "./util.js?v=20261226r";
import { montagem3D, nomeLab } from "./lab3d.js?v=20261226r";

/* ---------- montagem: posições calculadas pelo tamanho real de cada peça (m) ---------- */
const ANG = 65 * Math.PI / 180;   // condensador a 65° da vertical (descendo para o coletor)
function geom(T){
  const m = T.manta, b = T["balao-destilacao"], c = T.condensador, e = T.erlenmeyer;
  const R = b.z / 2, cx = -b.x / 2 + R;                 // centro do corpo do balão (a saída lateral aponta para +x)
  const yb0 = m.y * 0.78;                                  // balão apoiado na cavidade da manta
  const braco = { x: b.x / 2, y: yb0 + b.y - 0.05 };       // ponta da saída lateral
  const L = c.y, fim = { x: braco.x + L * Math.sin(ANG), y: braco.y - L * Math.cos(ANG) };
  const ye = fim.y - 0.012 - e.y, sobe = Math.max(0, -ye);   // se o coletor ficaria abaixo da mesa, ergue o aparelho
  return { cx, yb0, braco, fim, ye: ye + sobe, sobe };
}
export const PLANO = [
  { id: "suporte", passo: 6, pos: T => { const G = geom(T); return { x: G.cx, y: 0, z: -0.102 }; } },
  { id: "manta", passo: 7, pos: T => { const G = geom(T); return { x: G.cx, y: G.sobe }; } },
  { id: "balao-destilacao", passo: 8, pos: T => { const G = geom(T); return { x: 0, y: G.yb0 + G.sobe }; } },
  { id: "garra", passo: 8, pos: T => { const G = geom(T); return { x: G.cx, y: G.braco.y + G.sobe - 0.105, z: -0.05, ry: -Math.PI / 2 }; } },
  { id: "termometro", passo: 11, pos: T => { const G = geom(T); return { x: G.cx, y: G.braco.y + G.sobe - 0.012 }; } },
  { id: "condensador", passo: 12, pos: T => { const G = geom(T); return { x: G.fim.x, y: G.fim.y + G.sobe, rz: ANG }; } },
  { id: "erlenmeyer", passo: 14, pos: T => { const G = geom(T); return { x: G.fim.x + 0.01, y: G.ye }; } }
];

/* ---------- os 20 passos ---------- */
const Q = (q, ops, c, exp) => ({ tipo: "q", q, ops, c, exp });
const PECA = (id, q, exp) => ({ tipo: "peca", id, q, exp });
const PASSOS = [
  ["Identificar a mistura", Q("Água com sal de cozinha totalmente dissolvido é:", ["Mistura homogênea (uma fase, dois componentes)", "Mistura heterogênea", "Substância pura", "Substância composta pura"], 0, "O sal dissolvido não forma fase separada: o sistema é monofásico, com 2 componentes.")],
  ["Escolher o método", Q("Queremos recuperar a ÁGUA. Qual método?", ["Destilação simples", "Filtração", "Decantação", "Evaporação ao sol"], 0, "A filtração não retém o sal dissolvido; a evaporação perde a água. A destilação recupera o solvente.")],
  ["Propriedade explorada", Q("Que propriedade a destilação simples explora aqui?", ["Diferença de temperatura de ebulição (água 100 °C × NaCl 1465 °C)", "Diferença de densidade", "Magnetismo", "Tamanho das partículas"], 0, "A água vaporiza; o sal, não volátil, fica no balão.")],
  ["EPIs", { tipo: "epi" }],
  ["Inspecionar as vidrarias", Q("Antes de montar, o que verificar nas vidrarias?", ["Se há trincas, lascas ou estrelas no vidro", "Se estão quentes", "Se têm etiqueta colorida", "Nada"], 0, "Vidro trincado pode quebrar ao aquecer.")],
  ["Posicionar o suporte", PECA("suporte", "Qual peça sustenta o balão e o condensador com garras?", "O suporte universal: base pesada e haste vertical.")],
  ["Fonte de aquecimento", PECA("manta", "Qual fonte de calor é a mais segura para aquecer o balão de fundo redondo?", "A manta aquecedora envolve o fundo redondo e não tem chama.")],
  ["Prender o balão", PECA("balao-destilacao", "Qual vidraria recebe a solução e tem saída lateral para o vapor?", "O balão de destilação, preso pelo gargalo com a garra.")],
  ["Volume da solução", Q("O balão tem 250 mL. Quanto de solução colocar?", ["No máximo metade (cerca de 100 a 125 mL)", "Até a boca", "250 mL exatos", "10 mL"], 0, "Espaço livre evita que o líquido em ebulição suba pela saída lateral.")],
  ["Pedras de ebulição", Q("Para que servem as pedras de ebulição (porcelana porosa)?", ["Formam bolhas pequenas e evitam ebulição tumultuosa (superaquecimento)", "Aumentam a temperatura de ebulição", "Retêm o sal", "Condensam o vapor"], 0, "Elas fornecem núcleos para as bolhas. Nunca adicione com o líquido já quente.")],
  ["Termômetro", PECA("termometro", "Qual peça mede a temperatura do vapor que vai para o condensador?", "O bulbo fica na altura da saída lateral: mede o vapor, não o líquido.")],
  ["Condensador", PECA("condensador", "Qual peça transforma o vapor em líquido?", "O condensador de Liebig: tubo interno resfriado por água corrente na camisa externa.")],
  ["Mangueiras", Q("Como ligar a água do condensador?", ["Entrada pela conexão de baixo, saída pela de cima", "Entrada por cima, saída por baixo", "As duas mangueiras na mesma conexão", "Sem água: o ar resfria"], 0, "Em contracorrente a camisa fica cheia e a troca de calor é máxima.")],
  ["Frasco coletor", PECA("erlenmeyer", "Qual frasco recolhe o destilado na saída do condensador?", "Um erlenmeyer (ou béquer). O sistema não pode ficar vedado.")],
  ["Ordem de partida", Q("O que ligar primeiro?", ["A água do condensador, depois o aquecimento", "O aquecimento, depois a água", "Os dois juntos", "Tanto faz"], 0, "Sem água fria, o vapor sairia sem condensar.")],
  ["Aquecer e observar", { tipo: "sim" }],
  ["Interpretar as temperaturas", { tipo: "temp" }],
  ["Quando parar", { tipo: "parar" }],
  ["Desligar", { tipo: "ordem" }],
  ["Rendimento", { tipo: "rend" }]
];

/* ---------- simulação (modelo ideal: Kb = 0,512 °C·kg/mol, i = 2; NaCl satura a ~39 g/100 g perto de 100 °C) ---------- */
function novaSim(){ return { t: 0, Tl: 25, Tv: 25, agua: 100, sal: 10, dest: 0, P: 250, rodando: false, ferveu: false, secou: false, hist: [] }; }
const TEB = s => { const solub = 0.39 * s.agua, dis = Math.min(s.sal, solub); return 100 + 2 * 0.512 * (dis / 58.44) / Math.max(s.agua / 1000, 1e-6); };
function passo(s, dt){
  const ef = 0.7, q = s.P * ef * dt, teb = TEB(s);
  if (s.Tl < teb) { s.Tl = Math.min(teb, s.Tl + q / ((s.agua * 4.18) + s.sal * 0.86 + 150)); }   // 150 J/K: vidro do balão
  else { s.ferveu = true; const v = Math.min(s.agua, q / 2257); s.agua -= v; s.dest += v * 0.97; s.Tl = TEB(s); }        // 3% fica retido no aparelho
  const alvo = s.ferveu ? 100 : 25 + Math.max(0, s.Tl - 60) * 0.15;   // o bulbo só esquenta quando o vapor chega
  s.Tv += (alvo - s.Tv) * Math.min(1, dt / 25);
  if (s.agua < 3) s.secou = true;
  s.t += dt;
}

export function montar(el){
  let k = 0, m3d = null, sim = novaSim(), raf = 0, ultimo = 0, vel = 30;
  const pts = Array(20).fill(null), resp = {};
  el.innerHTML = `<h1>🔥 Destilação simples guiada</h1>
    <p class="lead">Separe a água de uma solução de água e sal em 20 passos. A montagem aparece em 3D com as peças do LABQUIM, e a simulação mostra as temperaturas do líquido e do vapor.</p>
    <div class="nota seg">🦺 Na escola, faça só com o professor: vidro, aquecimento e vapor quente. Aqui é seguro errar.</div>
    <div class="duas"><div id="dsCena"></div><div><nav class="etapas-nav" id="dsNav" aria-label="Passos"></nav><section class="painel" id="dsEt" tabindex="-1"></section>
      <div class="linha"><button type="button" class="bt" id="dsAnt">← Anterior</button><button type="button" class="bt pri" id="dsProx">Próximo →</button></div><p id="dsTot" class="dica"></p></div></div>`;
  montagem3D($("#dsCena", el), PLANO, { altura: 420 }).then(x => { m3d = x; if (m3d) { m3d.ate(k + 1); } });
  const total = () => pts.reduce((a, b) => a + (b || 0), 0);
  const marca = (i, ok) => { if (pts[i] !== null) return; pts[i] = ok ? 5 : 0; registrar(["misturas", "metodos", "propriedades", "seguranca", "vidrarias", "montagem", "vidrarias", "vidrarias", "montagem", "montagem", "vidrarias", "vidrarias", "montagem", "vidrarias", "seguranca", "execucao", "resultados", "execucao", "seguranca", "resultados"][i], ok, "pratica", "destilacao:" + (i + 1));
    $("#dsTot", el).textContent = `Pontos: ${total()} de 100 · ${pts.filter(x => x !== null).length} de 20 passos respondidos.`;
    if (pts.every(x => x !== null)) pontuar("destilacao-guiada", total(), 100); };
  const nav = () => $("#dsNav", el).innerHTML = PASSOS.map((p, i) => `<button type="button" class="bt mini" data-k="${i}" ${i === k ? 'aria-current="step"' : ""} title="${esc(p[0])}">${pts[i] === null ? "" : pts[i] ? "✅" : "❌"}${i + 1}</button>`).join("");
  const parar = () => { cancelAnimationFrame(raf); sim.rodando = false; };

  function grafico(cv){
    const c = cv.getContext("2d"), W = cv.width, H = cv.height, h = sim.hist, tm = Math.max(600, sim.t);
    c.clearRect(0, 0, W, H); c.font = "12px system-ui"; c.fillStyle = "#7d93a3"; c.strokeStyle = "#7d93a3"; c.lineWidth = 1;
    const X = s => 40 + (W - 50) * s / tm, Y = T => H - 24 - (H - 34) * (T - 20) / 90;
    c.beginPath(); c.moveTo(40, 8); c.lineTo(40, H - 24); c.lineTo(W - 8, H - 24); c.stroke();
    [20, 40, 60, 80, 100].forEach(T => c.fillText(T + "", 8, Y(T) + 4)); c.fillText("tempo (min)", W - 80, H - 6);
    const passoMin = tm > 1800 ? 10 : 5; for (let mm = passoMin; mm * 60 < tm; mm += passoMin) c.fillText(mm + "", X(mm * 60) - 6, H - 10);
    c.setLineDash([4, 4]); c.beginPath(); c.moveTo(40, Y(100)); c.lineTo(W - 8, Y(100)); c.stroke(); c.setLineDash([]);
    [["Tl", "#e0533d"], ["Tv", "#1c8fd6"]].forEach(([k2, cor]) => { c.strokeStyle = cor; c.lineWidth = 2; c.beginPath(); h.forEach((p, i) => i ? c.lineTo(X(p.t), Y(p[k2])) : c.moveTo(X(p.t), Y(p[k2]))); c.stroke(); });
  }
  function painelSim(c, i){
    c.innerHTML = `<div class="cond"><label class="campo">Potência da manta <select id="sP">${[150, 250, 400].map(w => `<option value="${w}" ${sim.P === w ? "selected" : ""}>${w} W</option>`).join("")}</select></label>
      <label class="campo">Velocidade <select id="sV">${[10, 30, 60].map(v => `<option value="${v}" ${vel === v ? "selected" : ""}>×${v}</option>`).join("")}</select></label></div>
      <div class="linha"><button type="button" class="bt pri" id="sGo">${sim.rodando ? "⏸ Pausar" : "▶ Aquecer"}</button><button type="button" class="bt" id="sStop">⏹ Desligar a manta</button><button type="button" class="bt mini" id="sRe">↺ Recomeçar</button></div>
      <canvas id="sCv" width="520" height="220" style="width:100%;max-width:520px" role="img" aria-label="Gráfico da temperatura pelo tempo"></canvas>
      <p class="dica"><span style="color:#e0533d">■</span> líquido no balão · <span style="color:#1c8fd6">■</span> termômetro (vapor na saída lateral)</p>
      <div id="sLeit" aria-live="polite"></div><div id="sFb"></div>`;
    const leit = () => {
      $("#sLeit", c).innerHTML = `<p>⏱ ${fmt(sim.t / 60, 1)} min · 🌡️ vapor <b>${fmt(sim.Tv, 1)} °C</b> · líquido <b>${fmt(sim.Tl, 1)} °C</b><br>💧 água no balão ${fmt(sim.agua, 1)} g · destilado ${fmt(sim.dest, 1)} g · sal ${sim.sal} g ${sim.agua * 0.39 < sim.sal ? "(já cristalizando)" : "(dissolvido)"}</p>`;
      grafico($("#sCv", c)); $("#sGo", c).textContent = sim.rodando ? "⏸ Pausar" : "▶ Aquecer";
    };
    const loop = ts => { const dt = Math.min(0.1, (ts - (ultimo || ts)) / 1000) * vel; ultimo = ts;
      for (let n = 0; n < 10; n++) passo(sim, dt / 10);
      if (!sim.hist.length || sim.t - sim.hist.at(-1).t > 5) sim.hist.push({ t: sim.t, Tl: sim.Tl, Tv: sim.Tv });
      leit(); if (sim.secou) { parar(); aviso($("#sFb", c), "erro", "⚠️ O balão secou! Aquecer até a secura pode trincar o vidro e decompor o resíduo. Recomece e desligue antes."); if (i === 17) marca(17, false); return; }
      if (sim.rodando) raf = requestAnimationFrame(loop); };
    $("#sP", c).onchange = e => sim.P = +e.target.value; $("#sV", c).onchange = e => vel = +e.target.value;
    $("#sGo", c).onclick = () => { if (sim.secou) return; sim.rodando = !sim.rodando; ultimo = 0; if (sim.rodando) raf = requestAnimationFrame(loop); leit(); if (i === 15 && sim.rodando) marca(15, true); };
    $("#sRe", c).onclick = () => { parar(); sim = novaSim(); painelSim(c, i); };
    $("#sStop", c).onclick = () => { parar(); leit();
      if (i !== 17) { aviso($("#sFb", c), "info", "Manta desligada. A decisão de quando parar é avaliada no passo 18."); return; }
      const fr = sim.dest / 100;
      if (!sim.ferveu) aviso($("#sFb", c), "erro", "Ainda não começou a destilar. Aqueça até recolher a maior parte da água.");
      else if (fr < 0.6) { aviso($("#sFb", c), "erro", `Você parou com ${fmt(sim.dest, 1)} g de destilado: ainda dá para recuperar mais água. Continue aquecendo.`); }
      else { marca(17, true); aviso($("#sFb", c), "ok", `✅ Boa decisão: parou com ${fmt(sim.agua, 1)} g de água no balão, sem deixar secar. Destilado: ${fmt(sim.dest, 1)} g.`); resp.dest = Math.round(sim.dest * 10) / 10; }
    };
    leit();
  }

  const etapa = () => {
    parar(); nav(); if (m3d) { m3d.ate(k + 1); const p = PASSOS[k][1]; m3d.destacar(p.tipo === "peca" ? p.id : null); }
    const [tit, p] = PASSOS[k], box = $("#dsEt", el);
    $("#dsAnt", el).disabled = k === 0; $("#dsProx", el).hidden = k === 19;
    box.innerHTML = `<h2 style="margin-top:0">Passo ${k + 1}: ${tit}</h2><div id="dC"></div>`; const c = $("#dC", box), i = k;
    if (p.tipo === "q" || p.tipo === "peca") {
      const q = p.tipo === "q" ? p : (() => { const errados = embaralhar(["bequer", "funil-vidro", "proveta", "kitassato", "capsula", "tubo-ensaio", "bico-bunsen", "funil-bromo", "pipeta-graduada"].filter(x => x !== p.id)).slice(0, 3), ops = embaralhar([p.id, ...errados]); return { q: p.q, ops: ops.map(nomeLab), c: ops.indexOf(p.id), exp: p.exp }; })();
      c.innerHTML = `<fieldset class="questao"><legend>${esc(q.q)}</legend><div class="ops">${q.ops.map((o, j) => `<button type="button" class="op" data-o="${j}">${esc(o)}</button>`).join("")}</div><div class="fb" aria-live="polite"></div></fieldset>`;
      $$("[data-o]", c).forEach(b => b.onclick = () => { const ok = +b.dataset.o === q.c; marca(i, ok); $$("[data-o]", c).forEach(x => { x.disabled = true; if (+x.dataset.o === q.c) x.classList.add("certa"); else if (x === b) x.classList.add("errada"); }); aviso($(".fb", c), ok ? "ok" : "erro", `${ok ? "✅" : "❌"} ${esc(q.exp)}${p.tipo === "peca" ? " A peça aparece na montagem em 3D." : ""}`); });
    } else if (p.tipo === "epi") {
      marcarTodos(c, embaralhar(["Óculos de proteção", "Jaleco de algodão", "Luvas térmicas para o material quente", "Sandália aberta", "Cabelo solto", "Lente de contato sem óculos"]), ["Óculos de proteção", "Jaleco de algodão", "Luvas térmicas para o material quente"], { titulo: "Marque os EPIs e atitudes corretas", aoConferir: fr => marca(i, fr === 1) });
    } else if (p.tipo === "sim") {
      c.innerHTML = `<p>Ligue o aquecimento e acompanhe as duas temperaturas. Recomeçar não tira pontos.</p><div id="dS"></div>`; painelSim($("#dS", c), i);
    } else if (p.tipo === "temp") {
      c.innerHTML = `<div id="dQ"></div>`;
      const q = { q: `Durante a destilação, o termômetro na saída lateral marca ≈ 100 °C, mas o líquido no balão está acima disso${sim.ferveu ? ` (na sua simulação, ${fmt(sim.Tl, 1)} °C)` : " (cerca de 101,8 °C no início)"}. Por quê?`, ops: ["O sal dissolvido eleva a temperatura de ebulição da solução (ebulioscopia), mas o vapor que sai é de água pura", "O termômetro está quebrado", "O vapor é de sal", "A pressão no balão é de 10 atm"], c: 0, exp: t({ medio: "Com soluto não volátil, a solução ferve acima de 100 °C, e a temperatura sobe à medida que a água sai e o sal concentra. O vapor que se condensa é água pura, a 100 °C (1 atm).", superior: "ΔTeb = i·Kb·b = 2 × 0,512 × 1,71 ≈ 1,8 °C no início; b cresce com a perda de solvente até a saturação (~6,7 mol/kg no modelo ideal)." }) };
      questao($("#dQ", c), q, { aoResponder: ok => marca(i, ok) });
    } else if (p.tipo === "parar") {
      c.innerHTML = `<p>Quando você deve desligar a manta? Continue a simulação e clique em <b>⏹ Desligar a manta</b> no momento certo: recupere a maior parte da água <b>sem deixar o balão secar</b>.</p><div id="dS"></div>`; painelSim($("#dS", c), i);
    } else if (p.tipo === "ordem") {
      ordenar(c, ["Desligar a manta aquecedora", "Esperar o balão esfriar com a água do condensador ainda ligada", "Fechar a água do condensador", "Desmontar quando tudo estiver frio"], { titulo: "Coloque o desligamento na ordem segura", aoConferir: fr => marca(i, fr === 1) });
    } else if (p.tipo === "rend") {
      const d = resp.dest ?? 85.0;
      c.innerHTML = `<p>Água inicial: <b>100,0 g</b>. Destilado recolhido${resp.dest ? " na sua simulação" : " (exemplo)"}: <b>${fmt(d, 1)} g</b>.</p>
        <label class="campo">Recuperação da água (%) = destilado ÷ água inicial × 100<input type="number" id="dR" step="0.1" inputmode="decimal"></label><button type="button" class="bt pri" id="dOk">Conferir</button><div id="dFb" aria-live="polite"></div>
        <p class="dica">Uma pequena parte (≈ 3% no modelo) fica molhando o condensador e as conexões; a água restante ficou no balão com o sal.</p>`;
      $("#dOk", c).onclick = () => { const v = parseFloat(String($("#dR", c).value).replace(",", ".")), cert = d; const ok = Math.abs(v - cert) <= 0.6;
        marca(i, ok); aviso($("#dFb", c), ok ? "ok" : "erro", `${ok ? "✅" : "❌"} ${fmt(d, 1)} ÷ 100,0 × 100 = ${fmt(cert, 1)}%.`); };
    }
    box.focus({ preventScroll: true });
  };
  $("#dsNav", el).onclick = e => { const b = e.target.closest("[data-k]"); if (b) { k = +b.dataset.k; etapa(); } };
  $("#dsAnt", el).onclick = () => { if (k > 0) { k--; etapa(); } };
  $("#dsProx", el).onclick = () => { if (k < 19) { k++; etapa(); } };
  etapa();
  return { desmontar(){ parar(); if (m3d) m3d.parar(); } };
}
