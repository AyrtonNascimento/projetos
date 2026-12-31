/* SeparaLab 360° · player das cenas 3D dos processos: passo a passo, narração, foto, vídeo, RA e RV.
   A cena (cenas3d.js) usa os modelos do LABQUIM; na RA e na RV ela entra como uma peça a mais do acervo,
   registrada só enquanto o estudante está na página. */
import * as THREE from "three";
import { esc, ler, reduzMov } from "./util.js?v=20261226s";
import { carregarLab, gravador, ehAdmin } from "./bequer3d.js?v=20261226s";
import { kit, CENA_DE } from "./cenas3d.js?v=20261226s";

const MOD = new URL("../../vidrariasequipamentos/", import.meta.url).href, V = "?v=20261231a";
let rv = null; const carregarRV = () => rv || (rv = import(MOD + "js/rarv.js?v=20261226b"));
function cssRV(){ if (document.getElementById("cssRarv")) return; const l = document.createElement("link"); l.id = "cssRarv"; l.rel = "stylesheet"; l.href = "../vidrariasequipamentos/rarv.css?v=20261226c"; document.head.appendChild(l); }
export const temCena = id => !!CENA_DE[id];
/* o que há no recipiente quando a simulação começa (componentes e fases), mostrado na própria cena */
const INICIO = {
  "destilacao-arraste": "cascas de laranja: o óleo essencial (limoneno) fica em glândulas da casca",
  "extracao-ll": "iodo dissolvido em água (uma fase) e o hexano à parte",
  "extracao-sl": "folhas secas de camomila (sólido) e água quente (líquido)",
  soxhlet: "amendoim moído: sólido com óleo dentro; hexano como solvente",
  ccd: "corante verde: parece uma substância só, mas é uma mistura",
  "cromatografia-coluna": "extrato verde de folhas: mistura de caroteno (laranja) e clorofilas (verde), que parece uma cor só",
  cg: "gasolina: um líquido só, mas é uma mistura de centenas de substâncias voláteis, com etanol",
  hplc: "refrigerante: solução com açúcar, cafeína, conservantes e corantes, tudo dissolvido",
  adsorcao: "água com corante dissolvido: uma fase só; filtrar não tira a cor",
  "separacao-ciclonica": "ar com pó fino de serragem: um sólido espalhado num gás (mistura heterogênea)",
  "coagulacao-floculacao": "água barrenta com argila tão fina que não assenta, e o coagulante (sulfato de alumínio)",
  "peneira-molecular": "etanol hidratado (cerca de 95,6% de etanol e 4,4% de água): uma mistura azeotrópica, e as bolinhas de zeólita",
  crioconcentracao: "suco de laranja: água com açúcares, ácidos, vitaminas e aromas dissolvidos (mistura homogênea na parte líquida)",
  liofilizacao: "morango fresco: cerca de 90% de água, presa numa estrutura sólida de fibras e açúcares",
  "extracao-supercritica": "café verde em grãos: a cafeína está espalhada dentro do grão, junto com centenas de outras substâncias",
  "separacao-eletrostatica": "fios elétricos picados: cobre (metal, conduz eletricidade) misturado com PVC (plástico isolante)",
  "correntes-foucault": "sucata triturada da coleta seletiva: alumínio, aço, PET e vidro misturados",
  dialise: "água com amido e sal dissolvidos: as partículas do amido são enormes, os íons do sal são pequenos",
  "osmose-reversa": "água salgada: solução de sal, uma fase só; nenhum filtro comum tira o sal",
  ultrafiltracao: "leite desnatado: água com lactose, sais e proteínas dispersas",
  nanofiltracao: "água dura: água com muitos íons cálcio e magnésio dissolvidos",
  "troca-ionica": "água dura: dissolvidos, íons Ca²⁺ e Mg²⁺ que atrapalham o sabão e formam crosta",
  eletroforese: "amostras de DNA: fragmentos de tamanhos diferentes, todos dissolvidos e invisíveis",
  sedimentacao: "água barrenta: água com areia e argila misturadas (mistura heterogênea)",
  prensagem: "pedaços de cana: fibras sólidas encharcadas de caldo líquido",
  cristalizacao: "sulfato de cobre sólido e água, ainda separados",
  recristalizacao: "ácido benzoico impuro: com carvão (insolúvel) e um corante amarelo (solúvel)",
  "destilacao-vacuo": "suco de fruta: água com açúcares e aromas dissolvidos (uma só fase)",
  catacao: "feijão misturado com pedrinhas e grãos estragados (sólidos de cor, forma e tamanho diferentes)",
  peneiracao: "areia misturada com pedras (dois sólidos de tamanhos diferentes)",
  ventilacao: "grãos com cascas e palha soltas (sólidos de densidades diferentes)",
  levigacao: "areia misturada com serragem sobre a calha, e água para lavar",
  "levigacao-garimpo": "cascalho com areia e grãos de ouro, mais água, na bateia",
  "separacao-magnetica": "limalha de ferro misturada com enxofre em pó (sem reação química)",
  flotacao: "areia misturada com serragem, e um béquer com água",
  "flotacao-densidade": "pedaços de plástico PET e PP misturados, e água",
  "flotacao-bolhas": "minério moído (mineral útil + ganga) em água com espumante",
  "dissolucao-fracionada": "sal de cozinha misturado com areia, e água",
  "sedimentacao-fracionada": "água barrenta: água com pedras, areia e argila em suspensão",
  decantacao: "água com areia: duas fases (líquido e sólido no fundo)",
  "decantacao-sl": "água com areia: duas fases (líquido e sólido no fundo)",
  "decantacao-ll": "água e óleo de soja: dois líquidos imiscíveis, duas fases",
  sifonacao: "água limpa sobre uma camada de areia no fundo do recipiente",
  filtracao: "água com sal dissolvido e areia: o sal some na água, a areia não",
  "filtracao-vacuo": "suspensão de um sólido fino em água",
  centrifugacao: "água com argila em suspensão (partículas finas que demoram a assentar)",
  "centrifugacao-sangue": "sangue com anticoagulante: plasma (água, proteínas e sais) com células suspensas",
  evaporacao: "água com sal de cozinha dissolvido: uma solução, uma única fase",
  "evaporacao-solvente": "água do mar: água com vários sais dissolvidos",
  "cristalizacao-fracionada": "solução quente com nitrato de potássio e cloreto de sódio dissolvidos",
  "destilacao-cachaca": "mosto fermentado da cana: água, etanol, açúcares e outras substâncias",
  "destilacao-petroleo": "petróleo bruto: mistura de muitos hidrocarbonetos",
  "liquefacao-fracionada": "ar atmosférico: nitrogênio, oxigênio, argônio, gás carbônico e vapor de água",
  "fusao-fracionada": "enxofre misturado com areia (sólidos com pontos de fusão muito diferentes)",
  sublimacao: "iodo misturado com areia (só virtual: o vapor de iodo é tóxico)",
  "cromatografia-papel": "extrato de folhas verdes com vários pigmentos dissolvidos",
  eta: "água bruta do rio: água com terra, argila, matéria orgânica e microrganismos"
};
const DEST_INICIO = { "destilacao-simples": "água com sal dissolvido: uma solução, uma única fase", "destilacao-fracionada": "água e etanol: dois líquidos miscíveis, uma única fase" };

/* materiais de cada cena, mostrados separados (como no dia a dia) antes de misturar: [objeto do MixBuilder, nome e estado] */
const MATS = {
  "destilacao-arraste": [["laranja", "cascas de laranja (o óleo está nelas)"], ["agua", "água (vira vapor)"]],
  "extracao-ll": [["iodo", "iodo (sólido)"], ["agua", "água"], ["hexano", "hexano (solvente apolar, inflamável)"]],
  "extracao-sl": [["cha", "folhas secas no sachê (sólido)"], ["agua", "água (o solvente)"]],
  soxhlet: [["sementes", "amendoim moído (sólido com óleo)"], ["hexano", "hexano (solvente, inflamável)"]],
  ccd: [["pigmento", "corantes alimentícios (verde, amarelo, azul)"], ["etanol", "eluente (álcool)"]],
  "cromatografia-coluna": [["folhas", "folhas verdes (de onde sai o extrato)"], ["hexano", "eluente apolar (hexano)"], ["acetona", "eluente mais polar (acetona)"]],
  cg: [["gasolina", "amostra de gasolina"], ["etanol", "padrão de etanol"]],
  hplc: [["refri", "refrigerante (sem gás, filtrado)"], ["agua", "fase móvel (água com metanol)"]],
  adsorcao: [["pigmento", "corante azul"], ["agua", "água"], ["carvao", "carvão ativado"]],
  "separacao-ciclonica": [["serragem", "serragem fina (sólido)"], ["ar", "ar (gás)"]],
  "coagulacao-floculacao": [["agua", "água"], ["argila", "argila (partículas muito finas)"], ["coagulante", "sulfato de alumínio (coagulante)"]],
  "peneira-molecular": [["etanol", "etanol hidratado (95,6%)"], ["agua", "água (4,4%)"], ["zeolita", "zeólita 3A (peneira molecular)"]],
  crioconcentracao: [["laranja", "suco de laranja"]],
  liofilizacao: [["morango", "morangos frescos (cerca de 90% de água)"]],
  "extracao-supercritica": [["cafe", "café verde em grãos"], ["agua", "água (para umedecer os grãos)"], ["co2", "gás carbônico (CO₂)"]],
  "separacao-eletrostatica": [["cabos", "fios elétricos picados: cobre + capa de PVC"]],
  "correntes-foucault": [["aluminio", "alumínio (latas)"], ["ferro", "aço"], ["pet", "PET"], ["vidro", "vidro"]],
  dialise: [["amido", "amido"], ["sal", "sal de cozinha"], ["agua", "água destilada"], ["iodo", "iodo (para o teste)"]],
  "osmose-reversa": [["sal", "sal"], ["agua", "água"]],
  ultrafiltracao: [["leite", "leite desnatado"]],
  nanofiltracao: [["agua", "água dura (com cálcio e magnésio)"]],
  "troca-ionica": [["agua", "água dura"], ["sal", "sal para regenerar a resina"]],
  eletroforese: [["dna", "amostras de DNA em microtubos"], ["pigmento", "corante de corrida (azul)"]],
  sedimentacao: [["areia", "areia (sólido, grãos maiores)"], ["argila", "argila (sólido, grãos muito finos)"], ["agua", "água (líquido)"]],
  prensagem: [["cana", "pedaços de cana-de-açúcar (fibras com caldo)"]],
  cristalizacao: [["cuso4", "sulfato de cobre (sólido azul)"], ["agua", "água (líquido)"]],
  recristalizacao: [["benzoico", "ácido benzoico impuro (sólido)"], ["carvao", "impureza insolúvel: carvão em pó"], ["agua", "água (líquido)"]],
  "destilacao-vacuo": [["agua", "água: a maior parte do suco"], ["acucar", "açúcares e aromas dissolvidos no suco"]],
  catacao: [["feijao", "feijão (sólido)"], ["pedras", "pedrinhas (sólido)"]],
  peneiracao: [["areia", "areia (sólido, grãos finos)"], ["pedras", "pedras (sólido, grãos grandes)"]],
  ventilacao: [["feijao", "grãos (sólido)"], ["casca", "cascas e palha (sólido leve)"]],
  levigacao: [["areia", "areia (sólido denso)"], ["serragem", "serragem (sólido leve)"], ["agua", "água (líquido)"]],
  "levigacao-garimpo": [["areia", "cascalho e areia (sólido)"], ["ouro", "ouro em pó (sólido muito denso)"], ["agua", "água (líquido)"]],
  "separacao-magnetica": [["ferro", "limalha de ferro (sólido, atraído pelo ímã)"], ["enxofre", "enxofre em pó (sólido)"]],
  flotacao: [["areia", "areia (sólido)"], ["serragem", "serragem (sólido)"], ["agua", "água (líquido)"]],
  "flotacao-densidade": [["pet", "PET (sólido, 1,38 g/cm³)"], ["pp", "PP (sólido, 0,90 g/cm³)"], ["agua", "água (líquido)"]],
  "flotacao-bolhas": [["pedras", "minério moído (sólido)"], ["agua", "água (líquido)"]],
  "dissolucao-fracionada": [["sal", "sal (sólido, solúvel)"], ["areia", "areia (sólido, insolúvel)"], ["agua", "água (líquido)"]],
  "sedimentacao-fracionada": [["agua", "água (líquido)"], ["pedras", "pedras (sólido)"], ["areia", "areia (sólido)"], ["argila", "argila (sólido muito fino)"]],
  decantacao: [["agua", "água (líquido)"], ["areia", "areia (sólido)"]],
  "decantacao-sl": [["agua", "água (líquido)"], ["areia", "areia (sólido)"]],
  "decantacao-ll": [["agua", "água (líquido, 1,00 g/cm³)"], ["oleo", "óleo de soja (líquido, 0,92 g/cm³)"]],
  sifonacao: [["agua", "água (líquido)"], ["areia", "areia (sólido)"]],
  filtracao: [["agua", "água (líquido)"], ["sal", "sal (sólido, solúvel)"], ["areia", "areia (sólido, insolúvel)"]],
  "filtracao-vacuo": [["agua", "água (líquido)"], ["argila", "sólido fino (argila)"]],
  centrifugacao: [["agua", "água (líquido)"], ["argila", "argila (sólido muito fino)"]],
  "centrifugacao-sangue": [["sangue", "sangue com anticoagulante (mistura heterogênea)"]],
  evaporacao: [["agua", "água (líquido)"], ["sal", "sal de cozinha (sólido)"]],
  "evaporacao-solvente": [["agua", "água do mar (líquido)"], ["sal", "sais dissolvidos nela (sólidos)"]],
  "cristalizacao-fracionada": [["kno3", "nitrato de potássio (sólido)"], ["sal", "cloreto de sódio (sólido)"], ["agua", "água (líquido)"]],
  "destilacao-simples": [["agua", "água (líquido)"], ["sal", "sal de cozinha (sólido)"]],
  "destilacao-fracionada": [["agua", "água (líquido, ferve a 100 °C)"], ["etanol", "etanol (líquido, ferve a 78 °C)"]],
  "destilacao-cachaca": [["agua", "água (líquido)"], ["etanol", "etanol formado na fermentação (líquido)"], ["acucar", "açúcares da cana (sólido dissolvido)"]],
  "liquefacao-fracionada": [["ar", "ar atmosférico (gás)"], ["n2", "nitrogênio: 78% do ar"], ["o2", "oxigênio: 21% do ar"]],
  "fusao-fracionada": [["enxofre", "enxofre (sólido, funde a 115 °C)"], ["areia", "areia (sólido, funde acima de 1 600 °C)"]],
  sublimacao: [["iodo", "iodo (sólido que sublima; só virtual)"], ["areia", "areia (sólido)"]],
  "cromatografia-papel": [["etanol", "álcool (solvente, líquido)"], ["pigmento", "pigmentos das folhas"]],
  eta: [["agua", "água do rio (líquido)"], ["argila", "argila e terra (sólido fino)"], ["areia", "areia (sólido)"]]
};
/* acrescenta o passo "Conhecer os materiais": os componentes aparecem separados; a montagem some até o passo seguinte */
function comMateriais(K, cena, id, EMB){
  const lista = (MATS[id] || []).filter(([e]) => EMB[e]); if (!lista.length) return;
  K.g.updateMatrixWorld(true); const box = new THREE.Box3();
  K.g.children.forEach(o => { if (o.isSprite || o.isInstancedMesh || !o.visible) return; o.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.visible) box.expandByObject(m, false); }); });
  if (box.isEmpty()) return; const t = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const vit = new THREE.Group(), passo = Math.min(t.x, .9) / Math.max(lista.length, 2), alvo = Math.min(passo * .78, Math.max(t.y, .12) * .55);
  const prat = new THREE.Mesh(new THREE.BoxGeometry(passo * lista.length + .04, .012, Math.max(.12, alvo * .9)), new THREE.MeshStandardMaterial({ color: 0xc9a46f, roughness: .7 })); prat.position.y = -.006; vit.add(prat);
  let topo = 0; const itens = [];
  lista.forEach(([e, nome], i) => {
    const it = EMB[e](), g = it.g, b = new THREE.Box3().setFromObject(g), sz = b.getSize(new THREE.Vector3()), f = alvo / Math.max(sz.x, sz.y, sz.z, .01);
    const h = new THREE.Group(); h.add(g); g.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); h.scale.setScalar(f); h.position.x = (i - (lista.length - 1) / 2) * passo; vit.add(h);
    if (it.tick) K.anims.push(tt => { if (vit.visible) it.tick(tt); });
    const r = K.rotulo(nome, 0, 0, 0); vit.add(r); topo = Math.max(topo, sz.y * f); itens.push([r, h.position.x]);
  });
  itens.forEach(([r, x], i) => r.position.set(x, topo + .02 + i * alvo * .6, .02));   // rótulos em degraus: não se sobrepõem nem em tela estreita
  vit.position.set(c.x, Math.max(box.min.y, c.y - alvo * .8), c.z); vit.visible = false; K.add(vit); vit.children.forEach(o => { if (o.isSprite) o.visible = true; });
  let guardado = null;
  const esconder = () => { if (guardado) return; guardado = K.g.children.filter(o => o !== vit).map(o => [o, o.visible]); guardado.forEach(([o]) => o.visible = false); vit.visible = true; };
  const mostrar = () => { if (!guardado) return; guardado.forEach(([o, v]) => o.visible = v); guardado = null; vit.visible = false; };
  cena.passos = cena.passos.map(p => [p[0], p[1], p[2], k => { mostrar(); p[3](k); }]);
  const nomes = lista.map(([, n]) => n.replace(/ \(.*\)$/, "")).join(", ");
  cena.passos.unshift(["Conhecer os materiais", lista.length > 1 ? `Antes de misturar, veja cada material separado: ${nomes}. Repare no estado físico e no aspecto de cada um: são essas diferenças que vão permitir separá-los depois.` : `Antes de começar, veja o material: ${nomes}. Por fora ele parece uma coisa só, mas é uma mistura, e o processo vai mostrar seus componentes.`, 3.5, k => { cena.passos[1][3](0); esconder(); }]);
}

/* monta a cena, aplica o estado (passo s, progresso k) e anima os efeitos contínuos */
function instanciar(L, id, X, EMB = {}){
  const K = kit(L), cena = CENA_DE[id](K, X);
  cena.passos[0][3](0); comMateriais(K, cena, id, EMB);
  const aplicar = (s, k) => { for (let i = 0; i < s; i++) cena.passos[i][3](1); cena.passos[s][3](k); };
  aplicar(0, 0);
  return { K, cena, aplicar, tick: t => K.anims.forEach(f => f(t)) };
}

export async function cena3D(el, id, { altura = 420, aoPasso } = {}){
  if (!CENA_DE[id]) { el.innerHTML = ""; return null; }
  el.innerHTML = `<p class="dica">Carregando a simulação 3D…</p>`;
  const [L, dest, mix] = await Promise.all([carregarLab(), id.startsWith("destilacao") ? import("./destilacao.js?v=20261226s") : Promise.resolve({}), import("./mix3d.js?v=20261226s").catch(() => ({}))]).catch(() => [null]);
  if (!L || !L.suporta3D()) { el.innerHTML = `<p class="nota">Este aparelho não exibe 3D (WebGL). Os passos do processo aparecem em texto logo abaixo.</p>`; return null; }
  const X = { PLANO: dest.PLANO }, EMB = (mix && mix.EMBALAGENS) || {};
  let I = instanciar(L, id, X, EMB); const { cena } = I, N = cena.passos.length;
  el.innerHTML = `<div class="c3d">
    <div class="c3d-topo"><b>🎬 ${esc(cena.titulo)}</b><span class="dica">simulação 3D com as vidrarias do LABQUIM em tamanho real</span><span class="dica c3d-gire">📱↻ Gire o celular para a cena ficar maior.</span></div>
    <div class="b3d-palco c3d-palco" style="height:${altura}px"><div class="c3d-leg" aria-hidden="true"></div><div class="c3d-ocorre" aria-hidden="true"></div></div>
    <div class="c3d-barra" role="progressbar" aria-label="Progresso da simulação" aria-valuemin="0" aria-valuemax="${N}"><i></i></div>
    <div class="linha c3d-ctl">
      <button type="button" class="bt mini" data-a="ant" aria-label="Passo anterior">⏮</button>
      <button type="button" class="bt pri" data-a="play">▶ Ver o processo</button>
      <button type="button" class="bt mini" data-a="prox" aria-label="Próximo passo">⏭</button>
      <button type="button" class="bt mini" data-a="re">↺ Recomeçar</button>
      <button type="button" class="bt mini" data-a="cheia" aria-pressed="false">⛶ Tela cheia</button>
      <button type="button" class="bt mini" data-a="voz" aria-pressed="false">🔊 Narrar</button>
      <button type="button" class="bt mini" data-a="info" aria-pressed="true">ℹ️ Explicação na cena</button>
      <button type="button" class="bt mini" data-a="foto" hidden>📷 Foto</button>
      <button type="button" class="bt mini" data-a="grav" hidden>⏺ Gravar vídeo</button>
    </div>
    <div class="linha c3d-ctl">
      <button type="button" class="bt mini" data-a="ra" hidden>📱 RA na mesa</button>
      <button type="button" class="bt mini" data-a="caixa">🥽 Óculos VR Box</button>
      <button type="button" class="bt mini" data-a="tela">📱 Bancada virtual</button>
      <button type="button" class="bt mini" data-a="xr" hidden>🕶️ Visor de RV</button>
    </div>
    <ol class="c3d-passos">${cena.passos.map((p, i) => `<li><button type="button" data-p="${i}"><b>${i + 1}</b> ${esc(p[0])}</button></li>`).join("")}</ol>
    <div class="c3d-agora" aria-live="polite"></div>
    <p class="dica c3d-msg" role="status"></p></div>`;
  const $q = s => el.querySelector(s), palco = $q(".c3d-palco");
  const visor = new L.Visor(palco, { autoGirar: false, foto: true });
  const box = new THREE.Box3(); I.K.g.updateMatrixWorld(true);
  I.K.g.children.forEach(o => { if (o.userData.semMedida || o.isSprite || o.isInstancedMesh || !o.visible) return; o.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.visible) box.expandByObject(m, false); }); });
  if (box.isEmpty()) box.setFromObject(I.K.g);
  const t3 = box.getSize(new THREE.Vector3()), cx = box.getCenter(new THREE.Vector3());
  I.K.g.userData.tamanho = { x: t3.x, y: t3.y, z: t3.z, max: Math.max(t3.x, t3.y, t3.z) };
  const centrar = () => { visor.controles.target.set(cx.x, cx.y, cx.z); visor.camera.position.x += cx.x; visor.camera.position.z += cx.z; visor.controles.update(); };
  visor.mostrar("sl-cena", I.K.g); centrar();
  // ao entrar ou sair da tela cheia o formato da área muda (no celular em pé fica alta): enquadra a cena de novo
  const reenquadrar = () => requestAnimationFrame(() => requestAnimationFrame(() => { visor.redimensionar(); visor.enquadrar(); centrar(); }));
  const ini = cena.inicio || INICIO[id] || DEST_INICIO[id] || ""; let info = true;
  let s = 0, k = 0, play = false, voz = false, hora = 0, ult = performance.now(), espera = 0;
  const mostrar = () => {
    const [tit, conc] = cena.passos[s];
    $q(".c3d-agora").innerHTML = `<p class="c3d-num">Passo ${s + 1} de ${N}</p><h3>${esc(tit)}</h3><p>${esc(conc)}</p>`;
    $q(".c3d-leg").textContent = `${s + 1}/${N} · ${tit}`;
    $q(".c3d-ocorre").innerHTML = (s === 0 && ini ? `<p><b>🧪 No início:</b> ${esc(ini)}</p>` : "") + `<p><b>🔎 O que está acontecendo:</b> ${esc(conc)}</p>`;
    el.querySelectorAll("[data-p]").forEach((b, i) => { b.classList.toggle("feito", i < s); b.classList.toggle("atual", i === s); b.setAttribute("aria-current", i === s ? "step" : "false"); });
    if (voz) ler(`${tit}. ${conc}`);
  };
  const barra = () => { $q(".c3d-barra i").style.width = ((s + k) / N * 100) + "%"; $q(".c3d-barra").setAttribute("aria-valuenow", String(s + 1)); };
  const ir = (n, kk = 0) => { const antes = s; s = Math.max(0, Math.min(N - 1, n)); k = kk; I.aplicar(s, k); mostrar(); barra(); if (aoPasso && s !== antes) aoPasso(s); };
  const parar = () => { play = false; $q("[data-a=play]").textContent = s === N - 1 && k >= 1 ? "↺ Ver de novo" : "▶ Continuar"; };
  const q0 = visor.quadro;
  visor.quadro = () => {
    const agora = performance.now(), dt = Math.min(.1, (agora - ult) / 1000); ult = agora;
    if (!reduzMov() || play) hora += dt;
    if (play) {
      if (espera > 0) { espera -= dt; if (espera <= 0) { ir(s + 1); } }
      else { k = Math.min(1, k + dt / cena.passos[s][2]); I.aplicar(s, k); barra(); if (k >= 1) { if (s < N - 1) espera = voz ? 2.5 : .9; else parar(); } }
    }
    I.tick(hora); q0();
  };
  visor.renderer.setAnimationLoop(visor.quadro);
  const io = new IntersectionObserver(([en]) => visor.renderer.setAnimationLoop(en.isIntersecting ? visor.quadro : null)); io.observe(palco);
  const grav = gravador(visor.renderer.domElement, () => ({ titulo: `${cena.titulo} · passo ${s + 1}: ${cena.passos[s][0]}`, texto: info ? (s === 0 && ini ? `No início: ${ini}. ` : "") + cena.passos[s][1] : "" }), "separalab-" + id);
  const capAdm = () => { if (!el.isConnected) return; const a = ehAdmin(); $q("[data-a=foto]").hidden = !a; $q("[data-a=grav]").hidden = !a || !grav.podeGravar(); };
  capAdm(); document.addEventListener("geptec:login", capAdm);
  el.addEventListener("click", e => {
    const p = e.target.closest("[data-p]"); if (p) { play = false; ir(+p.dataset.p); parar(); return; }
    const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
    if (a === "play") { if (play) { parar(); return; } if (s === N - 1 && k >= 1) ir(0); play = true; espera = 0; b.textContent = "⏸ Pausar"; if (voz && k === 0) mostrar(); }
    if (a === "ant") { play = false; ir(k > .05 ? s : s - 1); parar(); }
    if (a === "prox") { play = false; ir(s, 1); if (s < N - 1) ir(s + 1); parar(); }
    if (a === "re") { play = false; ir(0); parar(); }
    if (a === "voz") { voz = !voz; b.setAttribute("aria-pressed", String(voz)); if (voz) mostrar(); else if ("speechSynthesis" in window) speechSynthesis.cancel(); }
    if (a === "info") { info = !info; b.setAttribute("aria-pressed", String(info)); $q(".c3d-ocorre").hidden = !info; }
    if ((a === "foto" || a === "grav") && !ehAdmin()) return;
    if (a === "foto") grav.foto();
    if (a === "grav") { const on = grav.gravar(); b.textContent = on ? "⏹ Parar e salvar o vídeo" : "⏺ Gravar vídeo"; b.classList.toggle("pri", on); if (on && !play) { ir(0); play = true; $q("[data-a=play]").textContent = "⏸ Pausar"; } }
    if (a === "cheia") alternarCheia();
    if (["ra", "caixa", "tela", "xr"].includes(a)) abrirRV(a);
  });
  /* tela cheia: a cena, os controles e a explicação ocupam a tela toda.
     Sem a API de tela cheia (iPhone), a mesma área cobre a página. Esc ou o botão saem. */
  const caixa = $q(".c3d"), bCheia = $q("[data-a=cheia]");
  const nativa = () => document.fullscreenElement === caixa || document.webkitFullscreenElement === caixa;
  const marcarCheia = on => {
    caixa.classList.toggle("c3d-cheia", on); document.documentElement.classList.toggle("c3d-trava", on && !nativa());
    bCheia.textContent = on ? "✕ Sair da tela cheia" : "⛶ Tela cheia"; bCheia.setAttribute("aria-pressed", String(on));
    reenquadrar();
  };
  const naCheia = () => caixa.classList.contains("c3d-cheia");
  function alternarCheia(){
    if (naCheia()) { if (nativa()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else marcarCheia(false); bCheia.focus(); return; }
    const pedir = caixa.requestFullscreen || caixa.webkitRequestFullscreen;
    if (pedir) { const r = pedir.call(caixa); marcarCheia(true); if (r && r.catch) r.catch(() => marcarCheia(true)); }
    else marcarCheia(true);
  }
  const aoMudar = () => { if (!nativa() && naCheia() && !document.documentElement.classList.contains("c3d-trava")) marcarCheia(false); else if (nativa()) marcarCheia(true); };
  document.addEventListener("fullscreenchange", aoMudar); document.addEventListener("webkitfullscreenchange", aoMudar);
  const teclaCheia = e => { if (e.key === "Escape" && naCheia() && !nativa()) { marcarCheia(false); bCheia.focus(); } };
  document.addEventListener("keydown", teclaCheia);
  /* RA e RV: a cena vira uma peça do acervo (temporária), com a animação rodando por conta própria */
  const ID = "sl-cena-" + id; let anima = 0;
  const registrar = () => {
    L.CONSTRUTORES[ID] = () => { const J = instanciar(L, id, X, EMB); J.aplicar(s, k); let tt = 0, ss = s, kk = k; clearInterval(anima);
      anima = setInterval(() => { tt += .033; if (kk < 1) { kk = Math.min(1, kk + .033 / cena.passos[ss][2]); } else if (ss < N - 1) { ss++; kk = 0; } else { ss = 0; kk = 0; } J.aplicar(ss, kk); J.tick(tt); }, 33);
      // a RV mede a peça com tudo dentro, até o que ainda está oculto (há efeitos de 2 m): ela mede só uma caixa invisível
      // do tamanho da montagem medida aqui, e a cena entra logo depois, já centrada sobre a bancada
      const g = new THREE.Group(), med = new THREE.Mesh(new THREE.BoxGeometry(t3.x, t3.y, t3.z)); med.visible = false; med.position.copy(cx); g.add(med);
      queueMicrotask(() => g.add(J.K.g)); return g; };
    const A = window.LABQUIM_ACERVO; if (A && !A.some(m => m.id === ID)) A.push({ id: ID, nome: cena.titulo, categoria: "Processos de separação (SeparaLab)", modelo3d: "original" });
  };
  const desregistrar = () => { clearInterval(anima); delete L.CONSTRUTORES[ID]; const A = window.LABQUIM_ACERVO; if (A) { const i = A.findIndex(m => m.id === ID); if (i >= 0) A.splice(i, 1); } };
  async function abrirRV(modo){
    const R = await carregarRV().catch(() => null); if (!R) { $q(".c3d-msg").textContent = "Não foi possível carregar a RA/RV agora."; return; }
    cssRV(); registrar(); visor.renderer.setAnimationLoop(null);
    const volta = () => { clearInterval(anima); visor.renderer.setAnimationLoop(visor.quadro); };
    try { if (modo === "ra") await R.iniciarWebXR(ID, volta); else await R.iniciarRV([ID], ID, modo, volta); }
    catch (e) { $q(".c3d-msg").textContent = "A RA/RV não iniciou: " + (e.message || e); volta(); }
  }
  carregarRV().then(async R => { if (await R.suportaXR("immersive-ar")) $q("[data-a=ra]").hidden = false; if (await R.suportaXR("immersive-vr")) $q("[data-a=xr]").hidden = false; }).catch(() => {});
  ir(0); parar(); $q("[data-a=play]").textContent = "▶ Ver o processo";
  /* aula ao vivo: quem conduz muda a etapa e a turma acompanha (a etapa é tocada até o fim, sem pular para a próxima) */
  const irPara = n => { if (n === s) return; play = false; ir(n); parar(); if (!reduzMov()) { const t0 = performance.now(), dur = cena.passos[s][2] * 1000, alvo = s; const passo = () => { if (s !== alvo || play) return; k = Math.min(1, (performance.now() - t0) / dur); I.aplicar(s, k); barra(); if (k < 1) requestAnimationFrame(passo); }; requestAnimationFrame(passo); } else ir(n, 1); };
  return { total: N, passo: () => s, irPara, parar(){ if (naCheia()) { if (nativa()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); marcarCheia(false); }
    document.removeEventListener("fullscreenchange", aoMudar); document.removeEventListener("webkitfullscreenchange", aoMudar); document.removeEventListener("keydown", teclaCheia); io.disconnect(); clearInterval(anima); desregistrar(); if ("speechSynthesis" in window && voz) speechSynthesis.cancel(); visor.destruir(); } };
}
