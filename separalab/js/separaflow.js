/* SeparaLab 360° · SeparaFlow (seção 46) e Missões científicas integradas (seção 47) */
import { $, $$, esc, embaralhar, fmt, P, salvar, pontuar, registrar, aviso, questao, reduzMov, ler } from "./util.js?v=20261224d";
import { classificar } from "./motor.js?v=20261224d";
import { SUBST } from "./materiais.js?v=20261224d";
import { METODOS, PROPRIEDADES } from "./metodos.js?v=20261224d";
import { FICHAS } from "./fichas.js?v=20261224d";
import { EST } from "./comparador.js?v=20261224d";
import { nomeLab } from "./lab3d.js?v=20261224d";
import { criarVisor } from "./desenho.js?v=20261224d";
import { REGRAS, fracaoDe, executar, melhorPureza, pureza, total, nome } from "./fluxo.js?v=20261224d";

const receita = s => s.split(",").map(p => { const [mat, q] = p.split(":"); return { mat, massa: +q }; });
const GRUPOS = [
  ["Sólidos secos", ["catacao", "peneiracao", "ventilacao", "levigacao", "separacao-magnetica", "flotacao-densidade", "dissolucao-fracionada", "fusao-fracionada", "sublimacao", "separacao-eletrostatica", "correntes-foucault"]],
  ["Sólido e líquido", ["decantacao", "decantacao-sl", "sifonacao", "sedimentacao-fracionada", "filtracao", "filtracao-vacuo", "centrifugacao", "centrifugacao-sangue"]],
  ["Líquidos e soluções", ["decantacao-ll", "evaporacao", "evaporacao-solvente", "cristalizacao-fracionada", "destilacao-simples", "destilacao-fracionada"]],
  ["Gases e análise", ["liquefacao-fracionada", "cromatografia-papel"]]
];
const PUREZA = 0.95;

/* Missões (seção 47). alvos: substâncias que devem terminar separadas (≥ 95% em massa); analise: exige a cromatografia */
export const MISSOES = [
  { id: "agua-limpa", emoji: "💧", nome: "Missão Água Limpa", mix: "agua:200,areia:30,sal:10", alvos: ["agua"],
    contexto: "Uma comunidade tem só água barrenta e salobra. Obtenha água sem a areia e sem o sal dissolvido.",
    q: { q: "Separar a areia e o sal garante que a água seja potável?", ops: ["Não: a separação física não elimina microrganismos; para beber, a água precisa de desinfecção e de controle de qualidade", "Sim, água destilada é sempre segura para beber em qualquer quantidade", "Sim, basta filtrar", "Não, porque o sal continua dissolvido depois da destilação"], c: 0, exp: "Na estação de tratamento, depois das etapas físicas vem a desinfecção (cloro, por exemplo). Água destilada também não tem os sais minerais da água de consumo." } },
  { id: "reciclagem", emoji: "♻️", nome: "Missão Reciclagem", mix: "pet:30,pp:30,aluminio:30,ferro:30", alvos: ["plastico_pet", "plastico_pp", "aluminio", "ferro"],
    contexto: "Na esteira de uma cooperativa chegam, triturados, PET, polipropileno (PP), alumínio e aço. Separe os quatro materiais.",
    q: { q: "Por que o PP flutua na água e o PET afunda?", ops: ["O PP é menos denso que a água (~0,91 g/cm³) e o PET é mais denso (~1,38 g/cm³)", "O PP é magnético", "O PET se dissolve na água", "O PP é maior"], c: 0, exp: "A flotação por diferença de densidade usa um líquido de densidade intermediária: aqui, a água." } },
  { id: "refinaria", emoji: "🛢️", nome: "Missão Refinaria", mix: "hexano:50,oleo:50,agua:100,areia:20", alvos: ["hexano", "oleo", "agua", "areia"], virtual: true,
    contexto: "Uma amostra simulada de petróleo chegou com água e areia. Separe o hexano (fração leve), o óleo pesado, a água e a areia. (Hexano é inflamável: só no laboratório virtual.)",
    q: { q: "Na refinaria, por que a destilação do petróleo é fracionada?", ops: ["Porque o petróleo é uma mistura de muitos líquidos miscíveis, e cada fração tem uma faixa de ebulição", "Porque o petróleo é uma substância pura", "Porque as frações são imiscíveis", "Para filtrar as impurezas"], c: 0, exp: "Gasolina, querosene e diesel são, cada um, misturas com faixas de ebulição; a coluna separa por faixas, não substâncias puras." } },
  { id: "salina", emoji: "🧂", nome: "Missão Salina", mix: "agua:300,sal:30,areia:20", alvos: ["nacl", "areia"],
    contexto: "Água do mar com areia foi recolhida. Recupere o sal e a areia (a água pode ser perdida, como numa salina).",
    q: { q: "Numa salina, qual propriedade permite obter o sal?", ops: ["A água é volátil e o sal não: a água evapora e o sal cristaliza", "O sal é magnético", "O sal é menos denso que a água", "O sal ferve antes da água"], c: 0, exp: "A evaporação usa a diferença de volatilidade; a água é perdida para o ar." } },
  { id: "sangue", emoji: "🩸", nome: "Missão Sangue e Ciência", mix: "sangue:10", alvos: ["plasma", "hemacias"], virtual: true,
    contexto: "Um laboratório clínico precisa do plasma de uma amostra com anticoagulante. Separe o plasma das hemácias. (Risco biológico: só no laboratório virtual.)",
    q: { q: "Por que as hemácias ficam no fundo do tubo?", ops: ["São mais densas que o plasma e a centrifugação acelera a sedimentação", "São magnéticas por causa do ferro", "Dissolvem-se no plasma", "São menores que os leucócitos"], c: 0, exp: "A centrífuga aumenta muitas vezes o efeito da gravidade; as células mais densas sedimentam primeiro." } },
  { id: "minerais", emoji: "⛏️", nome: "Missão Minerais", mix: "ouro:5,areia:100,ferro:20", alvos: ["ouro", "areia", "ferro"],
    contexto: "Um sedimento tem pepitas de ouro, areia e limalha de ferro. Separe os três sem usar mercúrio.",
    q: { q: "Por que não usar mercúrio no garimpo?", ops: ["O mercúrio é tóxico, contamina rios e peixes e se acumula nos organismos", "Porque ele dissolve a areia", "Porque é magnético", "Porque é mais barato não usar"], c: 0, exp: "A levigação (diferença de densidade) e a separação magnética não usam produtos tóxicos." } },
  { id: "pigmentos", emoji: "🌿", nome: "Missão Pigmentos", mix: "pigmento:0.5,etanol:20", alvos: [], analise: true,
    contexto: "Um extrato de folhas em álcool é verde. Descubra se o verde é um único pigmento ou uma mistura de pigmentos.",
    q: { q: "O que a cromatografia mostrou sobre o extrato verde?", ops: ["Que é uma mistura: carotenos, xantofilas e clorofilas a e b migram distâncias diferentes", "Que é uma substância pura, a clorofila", "Que o etanol é colorido", "Que o pigmento é magnético"], c: 0, exp: "Cada pigmento tem afinidade diferente pelo papel e pelo solvente; por isso as manchas se separam (fator de retenção diferente)." } },
  { id: "agroindustria", emoji: "🌾", nome: "Missão Agroindústria", mix: "feijao:100,pedras:20,casca:10", alvos: ["feijao", "pedras", "casca"],
    contexto: "Na beneficiadora, o feijão chegou com pedrinhas e cascas. Deixe o feijão limpo e separe o resto.",
    q: { q: "Que propriedade a ventilação explora?", ops: ["A diferença de densidade: a casca leve é levada pelo vento", "O magnetismo", "A temperatura de ebulição", "A solubilidade"], c: 0, exp: "A corrente de ar arrasta os sólidos leves e deixa os mais densos." } },
  { id: "ar", emoji: "🌬️", nome: "Missão Ar Atmosférico", mix: "ar:100", alvos: ["n2", "o2", "ar_g"], virtual: true,
    contexto: "Um hospital precisa de oxigênio e uma indústria de nitrogênio e argônio. Separe os gases do ar. (Condições criogênicas: só no virtual.)",
    q: { q: "Na destilação do ar líquido, qual gás sai primeiro (vaporiza a menor temperatura)?", ops: ["Nitrogênio (−196 °C)", "Oxigênio (−183 °C)", "Argônio (−186 °C)", "Todos juntos"], c: 0, exp: "Ordem de ebulição: N₂ (−196 °C), Ar (−186 °C), O₂ (−183 °C). O CO₂ e a água são retirados antes, na purificação, para não congelarem nos equipamentos." } },
  { id: "misteriosa", emoji: "❓", nome: "Missão Mistura Misteriosa", misterio: true,
    contexto: "Uma mistura desconhecida chegou ao laboratório. Use as pistas para descobrir o que há nela e separe todos os componentes." }
];
const MISTERIOS = [
  { mix: "ferro:20,enxofre:20,sal:10", alvos: ["ferro", "enxofre", "nacl"], pistas: ["Pó seco com grãos cinza-escuros, amarelos e brancos.", "Um ímã atrai os grãos escuros.", "Os grãos brancos somem na água; os amarelos não."],
    q: { q: "Por que não aquecer esta mistura para separar o enxofre por fusão?", ops: ["Ferro e enxofre reagem quando aquecidos e formam sulfeto de ferro (transformação química)", "O enxofre não derrete", "O sal explode", "O ferro derrete antes"], c: 0, exp: "Separação de misturas usa processos físicos; aquecer Fe + S provoca reação química." } },
  { mix: "agua:100,oleo:50,sal:10", alvos: ["agua", "oleo", "nacl"], pistas: ["Líquido com duas camadas.", "A camada de cima é oleosa e amarelada.", "A camada de baixo tem gosto salgado (nunca prove no laboratório!)."],
    q: { q: "Por que o sal fica na camada de baixo?", ops: ["O sal é iônico e se dissolve na água (polar), não no óleo (apolar)", "O sal é mais leve que o óleo", "O sal fica entre as camadas", "O sal se dissolve no óleo"], c: 0, exp: "Semelhante dissolve semelhante: compostos iônicos se dissolvem em solventes polares." } },
  { mix: "agua:100,etanol:50,areia:20", alvos: ["agua", "etanol", "areia"], pistas: ["Líquido incolor com um sólido no fundo.", "O líquido tem cheiro de álcool e é uma fase só.", "O líquido começa a ferver abaixo de 100 °C."],
    q: { q: "Por que o etanol obtido não chega a 100%?", ops: ["Água e etanol formam um azeótropo a cerca de 95,6% de etanol", "Porque a coluna é curta demais", "Porque a areia contamina", "Porque o etanol congela"], c: 0, exp: "No azeótropo, o vapor tem a mesma composição do líquido: a destilação comum não passa dali." } },
  { mix: "sal:20,areia:30", alvos: ["nacl", "areia"], pistas: ["Pó seco, com grãos brancos e grãos amarelados.", "Nenhum grão é atraído por ímã.", "Os grãos brancos se dissolvem na água."],
    q: { q: "Qual propriedade a dissolução fracionada explora?", ops: ["A diferença de solubilidade em água", "A diferença de densidade", "O magnetismo", "A temperatura de fusão"], c: 0, exp: "Só o sal se dissolve; a areia fica e é retirada por filtração." } }
];
const MIX_LIVRE = [["Água + areia + sal", "agua:100,areia:20,sal:10"], ["Água + óleo + sal", "agua:100,oleo:50,sal:10"], ["Ferro + enxofre + sal", "ferro:20,enxofre:20,sal:10"], ["Água + etanol + areia", "agua:100,etanol:50,areia:20"],
  ["Água + argila", "agua:100,argila:10"], ["Feijão + pedras + cascas", "feijao:100,pedras:20,casca:10"], ["Sal + areia", "sal:20,areia:30"], ["Ar", "ar:100"], ["Leite", "leite:103"], ["Sangue", "sangue:10"]];

const frac = (f, alvos = []) => { const t = total(f.s); return `<div class="fracao-cx${f.analise ? " analise" : ""}"><b>${esc(f.rot)}</b><div>${Object.entries(f.s).map(([id, m]) => { const p = m / t, al = alvos.includes(id) && p >= PUREZA; return `<span class="fracao${al ? " alvo" : ""}"><span class="cor" style="background:${SUBST[id].cor || "#999"}" aria-hidden="true"></span>${esc(nome(id))} · ${fmt(m, m < 10 ? 1 : 0)} g${Object.keys(f.s).length > 1 ? ` (${Math.round(p * 100)}%)` : ""}${al ? " ✅" : ""}</span>`; }).join("")}</div></div>`; };
function detalhe(id){
  const R = REGRAS[id], m = METODOS[id], f = FICHAS[id] || {}, e = EST[id] || ["—", "—", "—", "—"];
  const mats = (f.lab || []).slice(0, 6).map(nomeLab).join(", ") || "—";
  return `<dl class="sf-ficha"><dt>Bloco</dt><dd><b>${esc(m.nome)}</b></dd><dt>Propriedade explorada</dt><dd>${m.props.map(p => PROPRIEDADES[p]).join(", ")}</dd>
    <dt>Mistura de entrada</dt><dd>${esc(R.entrada)}</dd><dt>Frações de saída</dt><dd>${esc(R.saida)}</dd><dt>Materiais</dt><dd>${esc(mats)}</dd>
    <dt>Condições</dt><dd>${esc(R.cond)}</dd><dt>Eficiência estimada</dt><dd>${esc(e[1])} · tempo: ${esc(e[0])}</dd><dt>Resíduos gerados</dt><dd>${esc(R.residuo)}</dd></dl>
    <a href="#/processo/${id}">Abrir o processo completo (12 etapas)</a>`;
}

/* editor reutilizável: paleta + fluxograma + execução */
function editor(box, { mix, alvos = [], analise = false, salvarNome = "", aoExecutar }){
  let passos = [], sel = null, ultimo = null, anim = 0;
  box.innerHTML = `<div class="sf">
    <div class="sf-pal"><h3>Blocos</h3><p class="nota">Arraste um bloco para o fluxograma, ou toque nele e use <b>Adicionar</b>.</p>
      ${GRUPOS.map(([g, ids]) => `<h4>${g}</h4><div class="pal-blocos">${ids.map(id => `<button type="button" class="chip sf-b" draggable="true" data-id="${id}" aria-pressed="false">${esc(METODOS[id].nome)}</button>`).join("")}</div>`).join("")}
      <div class="sf-det" aria-live="polite"><p class="nota">Toque em um bloco para ver nome, propriedade, entrada, saídas, materiais, condições, eficiência e resíduos.</p></div></div>
    <div class="sf-mont"><h3>Fluxograma</h3><ol class="fluxo sf-fluxo" aria-label="Sequência de processos"></ol>
      <div class="sf-alvo" role="region" aria-label="Área para soltar blocos">⬇️ Solte aqui um bloco</div>
      <div class="linha"><button type="button" class="bt pri sf-exec">▶ Executar o fluxograma</button><button type="button" class="bt sf-limpar">Limpar</button>${salvarNome !== null ? `<button type="button" class="bt sf-salvar">💾 Salvar</button>` : ""}</div>
      <div class="sf-res" aria-live="polite"></div></div></div>`;
  const ol = $(".sf-fluxo", box), det = $(".sf-det", box), res = $(".sf-res", box);
  const desenhar = () => {
    ol.innerHTML = passos.length ? passos.map((id, i) => `<li class="bloco${ultimo ? (ultimo.log[i] && ultimo.log[i].ok ? " certo" : " falha") : ""}"><b>${esc(METODOS[id].nome)}</b>
      <span class="sf-acoes"><button type="button" class="bt mini" data-a="sobe" data-i="${i}" aria-label="Subir ${esc(METODOS[id].nome)}" ${i ? "" : "disabled"}>↑</button><button type="button" class="bt mini" data-a="desce" data-i="${i}" aria-label="Descer ${esc(METODOS[id].nome)}" ${i < passos.length - 1 ? "" : "disabled"}>↓</button><button type="button" class="bt mini" data-a="tira" data-i="${i}" aria-label="Remover ${esc(METODOS[id].nome)}">✕</button></span></li>`).join("") : `<li class="vazio" style="list-style:none">Nenhum bloco ainda.</li>`;
  };
  const add = id => { if (passos.length >= 12) return aviso(res, "erro", "Use no máximo 12 blocos."); passos.push(id); ultimo = null; desenhar(); ler(`${METODOS[id].nome} adicionado, passo ${passos.length}`); };
  $$(".sf-b", box).forEach(b => {
    b.onclick = () => { sel = b.dataset.id; $$(".sf-b", box).forEach(x => x.setAttribute("aria-pressed", String(x === b))); det.innerHTML = detalhe(sel) + `<p><button type="button" class="bt pri sf-add">➕ Adicionar ao fluxograma</button></p>`; $(".sf-add", det).onclick = () => add(sel); };
    b.ondragstart = e => { e.dataTransfer.setData("text/plain", b.dataset.id); e.dataTransfer.effectAllowed = "copy"; };
  });
  const zona = $(".sf-alvo", box);
  [zona, ol].forEach(z => { z.ondragover = e => { e.preventDefault(); zona.classList.add("sobre"); }; z.ondragleave = () => zona.classList.remove("sobre"); z.ondrop = e => { e.preventDefault(); zona.classList.remove("sobre"); const id = e.dataTransfer.getData("text/plain"); if (REGRAS[id]) add(id); }; });
  ol.onclick = e => { const b = e.target.closest("button[data-a]"); if (!b) return; const i = +b.dataset.i, a = b.dataset.a;
    if (a === "tira") passos.splice(i, 1); else { const j = a === "sobe" ? i - 1 : i + 1; [passos[i], passos[j]] = [passos[j], passos[i]]; }
    ultimo = null; desenhar(); };
  $(".sf-limpar", box).onclick = () => { passos = []; ultimo = null; res.innerHTML = ""; desenhar(); };
  const bs = $(".sf-salvar", box);
  if (bs) bs.onclick = () => { if (!passos.length) return aviso(res, "erro", "Monte o fluxograma antes de salvar."); P.fluxos.unshift({ mix, passos: [...passos], nome: salvarNome || mix, data: new Date().toISOString().slice(0, 10) }); P.fluxos.splice(20); salvar(); aviso(res, "certo", "Fluxograma salvo neste aparelho (e na sua conta, se você entrou)."); };
  $(".sf-exec", box).onclick = () => {
    if (!passos.length) return aviso(res, "erro", "Adicione pelo menos um bloco.");
    const r = ultimo = executar(fracaoDe(receita(mix)), passos); desenhar();
    const inc = r.log.filter(l => !l.ok).length, fezAnalise = r.log.some(l => l.ok && l.saidas.some(x => x.analise));
    const atingidos = alvos.filter(a => melhorPureza(r.ativas, a) >= PUREZA), sucesso = atingidos.length === alvos.length && (!analise || fezAnalise);
    res.innerHTML = `<h3>Execução no laboratório virtual</h3><ol class="sf-log">${r.log.map((l, i) => `<li class="${l.ok ? "ok" : "inc"}"><b>${esc(METODOS[l.met].nome)}</b> ${l.ok ? `<small>· aplicado em: ${esc(l.entrada.rot)}</small>
        <div class="sf-saidas">${l.saidas.map(f => frac(f, alvos)).join("")}${l.perdas.map(p => `<div class="fracao-cx perda"><b>🌫️ ${esc(p.rot)}</b></div>`).join("")}</div>${l.nota ? `<p class="nota">ℹ️ ${esc(l.nota)}</p>` : ""}`
        : `<div class="feedback erro">⛔ Incompatível: ${esc(l.motivo)}</div>`}</li>`).join("")}</ol>
      <h3>Frações finais</h3><div class="sf-saidas">${r.ativas.map(f => frac(f, alvos)).join("")}</div>
      ${alvos.length || analise ? `<div class="feedback ${sucesso ? "certo" : "info"}">${sucesso ? "🎉 Objetivo cumprido" : "Objetivo ainda não cumprido"}${alvos.length ? `: ${atingidos.length} de ${alvos.length} componentes separados com pureza ≥ 95%${alvos.length > atingidos.length ? ` (faltam: ${esc(alvos.filter(a => !atingidos.includes(a)).map(nome).join(", "))})` : ""}` : ""}${analise && !fezAnalise ? ". A análise dos pigmentos ainda não foi feita." : ""}.${inc ? ` ${inc} bloco(s) incompatível(is) não fizeram nada.` : ""}</div>` : ""}
      <p><button type="button" class="bt sf-bancada">🧪 Ver a execução passo a passo na bancada</button></p><div class="sf-banc" aria-live="polite"></div>`;
    $(".sf-bancada", res).onclick = () => bancada($(".sf-banc", res), r, alvos);
    if (aoExecutar) aoExecutar({ r, sucesso, inc, atingidos });
  };
  function bancada(alvo, r, alvos){
    clearTimeout(anim); let k = 0;
    const ok = r.log.filter(l => l.ok);
    const passo = () => {
      if (k >= ok.length) { alvo.insertAdjacentHTML("beforeend", `<p class="nota">Fim da execução.</p>`); return; }
      const l = ok[k++];
      alvo.insertAdjacentHTML("beforeend", `<div class="sf-etapa"><b>${esc(METODOS[l.met].nome)}</b> → ${l.saidas.map(f => `<span class="sf-frasco" title="${esc(f.rot)}">${Object.keys(f.s).map(id => `<i style="background:${SUBST[id].cor || "#999"}"></i>`).join("")}</span>`).join(" ")}${l.perdas.length ? " 🌫️" : ""}<br><span class="nota">${esc(l.saidas.map(f => f.rot).join(" · "))}</span></div>`);
      ler(`${METODOS[l.met].nome}: ${l.saidas.map(f => f.rot).join("; ")}`);
      anim = setTimeout(passo, reduzMov() ? 0 : 900);
    };
    alvo.innerHTML = ""; passo();
  }
  desenhar();
  return { parar(){ clearTimeout(anim); }, carregar(ps){ passos = [...ps]; ultimo = null; desenhar(); } };
}

function livre(el){
  let ed = null, visor = null;
  el.innerHTML = `<div class="cond"><label class="campo">Mistura de entrada<select id="sfMix">${MIX_LIVRE.map(([n, r]) => `<option value="${r}">${n}</option>`).join("")}</select></label></div>
    <div class="duas"><div id="sfVis"></div><div id="sfSis"></div></div><div id="sfEd"></div><div id="sfSalvos"></div>`;
  const montarEd = () => {
    const mix = $("#sfMix", el).value, r = classificar({ itens: receita(mix), T: 25 });
    if (visor) visor.parar(); visor = criarVisor($("#sfVis", el), { altura: 220 }); visor.atualizar(r);
    $("#sfSis", el).innerHTML = `<p><b>${esc(r.nome)}</b>: ${r.nFases} fase(s), ${r.nComp} componente(s) (${esc(r.componentes.map(c => nome(c.id || c)).join(", "))}).</p><p class="nota">Diferentes sequências podem funcionar. O sistema confere cada bloco pelas propriedades das substâncias e avisa quando um bloco não se aplica.</p>`;
    if (ed) ed.parar(); ed = editor($("#sfEd", el), { mix, alvos: r.componentes.map(c => c.id || c).filter(id => id !== "co2"), salvarNome: $("#sfMix", el).selectedOptions[0].text, aoExecutar: () => salvos() });
  };
  const salvos = () => { const L = P.fluxos.filter(f => f.mix === $("#sfMix", el).value); $("#sfSalvos", el).innerHTML = L.length ? `<h3>Fluxogramas salvos para esta mistura</h3><ul>${L.map((f, i) => `<li><button type="button" class="bt mini" data-i="${P.fluxos.indexOf(f)}">Carregar</button> ${esc(f.passos.map(id => METODOS[id] ? METODOS[id].nome : id).join(" → "))} <span class="nota">${esc(f.data || "")}</span></li>`).join("")}</ul>` : "";
    $$("#sfSalvos button", el).forEach(b => b.onclick = () => ed.carregar(P.fluxos[+b.dataset.i].passos)); };
  $("#sfMix", el).onchange = () => { montarEd(); salvos(); };
  montarEd(); salvos();
  return { parar(){ if (ed) ed.parar(); if (visor) visor.parar(); } };
}

function lista(el){
  el.innerHTML = `<p>Em cada missão: identifique o sistema (fases e componentes), monte o fluxograma, execute e interprete o resultado. Há mais de uma solução correta. Cada missão vale 100 pontos (identificação 20, separação 60, interpretação 20).</p>
    <div class="grade">${MISSOES.map(m => { const a = P.ativ["missao:" + m.id]; return `<a class="cartao" href="#/missoes/${m.id}"><span class="emoji" aria-hidden="true">${m.emoji}</span><b>${esc(m.nome)}</b><span>${esc(m.contexto)}</span>${m.virtual ? `<span class="etiqueta virtual">só virtual</span>` : ""}${a ? `<span class="selo">${a.p}/100</span>` : ""}</a>`; }).join("")}</div>`;
}

function missao(el, m0){
  const m = m0.misterio ? { ...m0, ...MISTERIOS[Math.floor(Math.random() * MISTERIOS.length)] } : m0;
  const r = classificar({ itens: receita(m.mix), T: 25 });
  const pts = { id: 0, sep: 0, int: 0 };
  let visor = null, ed = null, execs = 0, melhor = null;
  el.innerHTML = `<p><a href="#/missoes">← Missões</a></p><h2>${m.emoji} ${esc(m.nome)}</h2><p class="lead">${esc(m.contexto)}</p>
    <nav class="etapas-nav" aria-label="Etapas da missão"><button type="button" data-e="0" aria-current="step">1. Identificar</button><button type="button" data-e="1" disabled>2. Separar</button><button type="button" data-e="2" disabled>3. Interpretar</button></nav><div id="mE"></div>`;
  const E = $("#mE", el), nav = $$(".etapas-nav button", el);
  const ir = n => { nav.forEach((b, i) => { b.toggleAttribute("aria-current", i === n); if (i === n) b.setAttribute("aria-current", "step"); if (i <= n) b.disabled = false; }); if (ed) { ed.parar(); ed = null; } if (visor) { visor.parar(); visor = null; } [et1, et2, et3][n](); };
  nav.forEach(b => b.onclick = () => ir(+b.dataset.e));
  const comp = r.componentes.map(c => c.id || c);
  function et1(){
    E.innerHTML = `<div class="duas"><div id="mVis"></div><div>${m.misterio ? `<h3>Pistas</h3><ul>${m.pistas.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : `<p>Mistura: <b>${esc(receita(m.mix).map(x => `${x.mat} (${x.massa} g)`).join(", "))}</b></p>`}
      <label class="campo">Quantas fases o sistema tem (25 °C)?<input type="number" id="mF" min="1" max="8" inputmode="numeric"></label>
      <label class="campo">Quantos componentes (substâncias consideradas)?<input type="number" id="mC" min="1" max="8" inputmode="numeric"></label>
      <button type="button" class="bt pri" id="mOk">Conferir</button><div id="mFb" aria-live="polite"></div></div></div>`;
    visor = criarVisor($("#mVis", E), { altura: 230 }); visor.atualizar(r);
    $("#mOk", E).onclick = () => {
      const f = +$("#mF", E).value, c = +$("#mC", E).value; if (!f || !c) return aviso($("#mFb", E), "erro", "Responda as duas quantidades.");
      const okF = f === r.nFases, okC = c === r.nComp; pts.id = (okF ? 10 : 0) + (okC ? 10 : 0);
      registrar("fases", okF, "pratica", "missao:" + m.id); registrar("componentes", okC, "pratica", "missao:" + m.id);
      aviso($("#mFb", E), okF && okC ? "certo" : "info", `${okF ? "✅" : "❌"} Fases: ${r.nFases} · ${okC ? "✅" : "❌"} Componentes: ${r.nComp} (${esc(comp.map(nome).join(", "))}).<br>Sistema <b>${esc(r.nome)}</b>.${r.avisos && r.avisos.length ? `<br><span class="nota">${esc(r.avisos[0])}</span>` : ""}${m.id === "pigmentos" ? `<br><span class="nota">Simplificação: o extrato foi tratado como um componente; a próxima etapa mostra que ele é uma mistura de pigmentos.</span>` : ""}
        <br><button type="button" class="bt pri" id="mSeg">Seguir para a separação →</button>`);
      $("#mF", E).disabled = $("#mC", E).disabled = true; $("#mOk", E).disabled = true;
      $("#mSeg", E).onclick = () => ir(1);
    };
  }
  function et2(){
    E.innerHTML = `<p>${m.alvos.length ? `Objetivo: separar <b>${esc(m.alvos.map(nome).join(", "))}</b>, cada um com pureza de pelo menos 95%.` : "Objetivo: analisar o extrato e descobrir se é uma mistura."} Blocos incompatíveis custam pontos; você pode executar quantas vezes quiser (vale o melhor resultado).</p><div id="mEd"></div><div id="mFb2" aria-live="polite"></div>`;
    ed = editor($("#mEd", E), { mix: m.mix, alvos: m.alvos, analise: !!m.analise, salvarNome: m.nome, aoExecutar: ({ r, sucesso, inc, atingidos }) => {
      execs++;
      const nota = sucesso ? Math.max(20, 60 - 10 * inc - 5 * Math.max(0, execs - 3)) : Math.round(30 * (m.alvos.length ? atingidos.length / m.alvos.length : 0));
      if (!melhor || nota > melhor.nota) melhor = { nota, sucesso, passos: r.log.map(l => l.met) };
      pts.sep = melhor.nota;
      registrar("metodos", sucesso, "pratica", "missao:" + m.id); registrar("execucao", inc === 0, "pratica", "missao:" + m.id);
      aviso($("#mFb2", E), sucesso ? "certo" : "info", `Separação: <b>${nota}/60</b> nesta execução (melhor: ${melhor.nota}/60). ${sucesso ? "" : "Revise a sequência: veja qual fração ainda está misturada e que propriedade pode separá-la."}<br><button type="button" class="bt ${sucesso ? "pri" : ""}" id="mSeg2">Seguir para a interpretação →</button>`);
      $("#mSeg2", E).onclick = () => ir(2);
    } });
  }
  function et3(){
    E.innerHTML = `<div id="mQ"></div><div id="mFim" aria-live="polite"></div>`;
    questao($("#mQ", E), m.q, { cat: "resultados", ref: "missao:" + m.id, aoResponder: ok => {
      pts.int = ok ? 20 : 0;
      const tot = pts.id + pts.sep + pts.int, a = pontuar("missao:" + m.id, tot, 100);
      registrar("reconstrucao", tot >= 70, "pratica", "missao:" + m.id);
      $("#mFim", E).innerHTML = `<div class="feedback ${tot >= 70 ? "certo" : "info"}"><b>${m.emoji} ${esc(m.nome)}: ${tot}/100</b> (identificação ${pts.id}/20 · separação ${pts.sep}/60 · interpretação ${pts.int}/20). Melhor resultado salvo: ${a.p}/100.
        ${melhor ? `<br>Sua sequência: ${esc(melhor.passos.map(id => METODOS[id].nome).join(" → "))}` : ""}
        ${m.virtual ? "<br>⚠️ Esta missão envolve materiais ou condições que ficam só no laboratório virtual." : ""}</div>
        <p><a class="bt" href="#/missoes">Outras missões</a> <button type="button" class="bt" id="mDe">Refazer</button></p>`;
      $("#mDe", E).onclick = () => missao(el, m0);
    } });
  }
  ir(0);
  return { parar(){ if (ed) ed.parar(); if (visor) visor.parar(); } };
}

export function montar(el, params = [], r = "separaflow"){
  const mis = r === "missoes";
  el.innerHTML = `<h1>${mis ? "🎯 Missões científicas" : "🔀 SeparaFlow"}</h1><p class="lead">${mis ? "Desafios com contexto real e mais de uma solução válida." : "Monte uma sequência de processos de separação arrastando blocos, execute no laboratório virtual e veja o que sai em cada etapa."}</p>
    <nav class="abas-int"><a href="#/separaflow" ${mis ? "" : `aria-current="page"`}>🔀 Editor livre</a><a href="#/missoes" ${mis ? `aria-current="page"` : ""}>🎯 Missões</a></nav><div id="sfC"></div>`;
  const c = $("#sfC", el);
  let t = null;
  if (!mis) t = livre(c);
  else { const m = MISSOES.find(x => x.id === params[0]); if (m) t = missao(c, m); else lista(c); }
  return { desmontar(){ if (t && t.parar) t.parar(); } };
}
