/* SeparaLab 360° · Fases e Componentes (seção 35) e Banco de sistemas (seção 38) */
import { $, $$, esc, P, t, ehSuperior, questao, botaoOuvir, registrar, pontuar } from "./util.js?v=20261224c";
import { miniaturas, abrirGrande } from "./materia3d.js?v=20261224c";
import { CENAS_FASES } from "./conceitos3d.js?v=20261224c";
import { SUBST, MAT } from "./materiais.js?v=20261224c";
import { classificar } from "./motor.js?v=20261224c";
import { SISTEMAS, cfgDe } from "./sistemas.js?v=20261224c";
import { criarVisor } from "./desenho.js?v=20261224c";
import { fasecheck } from "./fasecheck.js?v=20261224c";

const CONCEITOS = [
  ["Sistema", { fund: "A parte do mundo que escolhemos estudar, como o conteúdo de um copo.", medio: "Porção do universo delimitada para estudo (ex.: o conteúdo de um béquer)." }],
  ["Vizinhança", { fund: "Tudo o que está em volta do sistema.", medio: "Tudo o que está fora do sistema e pode trocar matéria ou energia com ele." }],
  ["Fronteira", { fund: "O limite entre o sistema e o resto (as paredes do copo, por exemplo).", medio: "Superfície, real ou imaginária, que separa o sistema da vizinhança." }],
  ["Sistema aberto", { fund: "Troca matéria e energia: uma panela destampada no fogo.", medio: "Troca matéria e energia com a vizinhança (ex.: béquer aberto aquecido)." }],
  ["Sistema fechado", { fund: "Troca só energia: uma lata de refrigerante fechada na geladeira.", medio: "Troca energia, mas não matéria (ex.: ampola lacrada aquecida)." }],
  ["Sistema isolado", { fund: "Não troca nada (na prática, uma garrafa térmica fechada chega perto).", medio: "Não troca matéria nem energia. É um modelo ideal; a garrafa térmica fechada é uma aproximação." }],
  ["Fase", { fund: "Cada parte do sistema que tem o mesmo aspecto em todos os pontos.", medio: "Porção fisicamente homogênea de um sistema: as mesmas propriedades (densidade, índice de refração, composição) em qualquer ponto dela.", superior: "Região do sistema com propriedades intensivas uniformes, separada das demais por interfaces. Gotas dispersas de um mesmo líquido formam uma única fase." }],
  ["Componente", { fund: "Cada substância diferente que existe no sistema.", medio: "Cada substância considerada na composição do sistema. Elementos químicos não são componentes: o NaCl é um componente com dois elementos.", superior: "Número de componentes independentes: C = N − R − r (N espécies químicas, R reações independentes em equilíbrio, r restrições de composição, como a eletroneutralidade)." }],
  ["Interface", { fund: "A linha que separa duas fases, como entre a água e o óleo.", medio: "Superfície de contato entre duas fases. Não é uma fase." }],
  ["Sistema homogêneo", { fund: "Tem uma só fase.", medio: "Apresenta uma única fase (monofásico)." }],
  ["Sistema heterogêneo", { fund: "Tem mais de uma fase.", medio: "Apresenta duas ou mais fases (polifásico em sentido amplo)." }],
  ["Monofásico", { medio: "Uma fase. Ex.: água com sal totalmente dissolvido." }],
  ["Bifásico", { medio: "Duas fases. Ex.: água e óleo; água e gelo." }],
  ["Trifásico", { medio: "Três fases. Ex.: água, óleo e areia." }],
  ["Tetrafásico", { medio: "Quatro fases. Ex.: água, gelo, óleo e areia (a 0 °C)." }],
  ["Polifásico", { medio: "Muitas fases. O termo é usado para sistemas com mais de quatro fases (e, em alguns livros, para qualquer sistema com duas ou mais)." }]
];
const ABERTO = [
  ["Panela destampada fervendo água", "aberto", "O vapor sai (matéria) e o fogo fornece calor (energia)."],
  ["Lata de refrigerante fechada esfriando na geladeira", "fechado", "Perde calor para a geladeira, mas nada entra ou sai da lata."],
  ["Café quente numa garrafa térmica bem fechada (por pouco tempo)", "isolado", "Aproximação de sistema isolado: quase não troca calor nem matéria. Com o tempo, esfria: nenhum sistema real é perfeitamente isolado."],
  ["Uma planta num vaso, ao sol", "aberto", "Troca água, gás carbônico e oxigênio (matéria) e recebe luz (energia)."],
  ["Ampola de vidro lacrada aquecida num banho", "fechado", "Recebe calor, mas a matéria fica dentro."]
];
export function montar(el){
  el.innerHTML = `
  <h1>🧩 Fases e Componentes</h1>
  <p class="lead">${t({ fund: "Fase é o que você vê com o mesmo aspecto em todo lugar. Componente é cada substância. Não confunda: o número de um não é o número do outro.", medio: "Fase é uma porção fisicamente homogênea do sistema; componente é cada substância considerada na sua composição. A quantidade de fases não corresponde necessariamente à de componentes." })}</p>
  <div class="grade" id="fcConc"></div>
  <section class="painel"><h2 style="margin-top:0">Aberto, fechado ou isolado?</h2><div id="fcAb"></div></section>
  <section class="painel">
    <h2 style="margin-top:0">Fases ≠ componentes</h2>
    <div class="tabela"><table><thead><tr><th>Sistema</th><th>Fases</th><th>Componentes</th><th>O que ensina</th></tr></thead><tbody>
      <tr><td>Água líquida e gelo (0 °C)</td><td>2</td><td>1</td><td>Uma substância pura pode formar sistema heterogêneo.</td></tr>
      <tr><td>Água, sal e açúcar dissolvidos</td><td>1</td><td>3</td><td>Vários componentes podem formar uma única fase.</td></tr>
      <tr><td>Água, gelo, óleo e areia (0 °C)</td><td>4</td><td>3</td><td>Há mais fases que componentes.</td></tr>
    </tbody></table></div>
    <h3>Nem toda heterogeneidade aparece a olho nu</h3>
    <p>${t({ fund: "O leite parece uma coisa só, mas no microscópio tem gotinhas de gordura espalhadas. Ele é heterogêneo.", medio: "Leite, sangue, maionese e neblina parecem uniformes, mas ao microscópio mostram partículas dispersas (coloides): são sistemas heterogêneos. O efeito Tyndall (um feixe de luz visível atravessando o líquido) é uma pista." })}</p>
    <div class="duas"><div id="fcLeite"></div><div><p class="dica">Toque em “Ver partículas” para observar a escala microscópica do leite.</p><button type="button" class="bt mini" id="fcLeiteP" aria-pressed="false">⚛️ Ver partículas</button><div id="fcLeiteR"></div></div></div>
  </section>
  ${ehSuperior() ? `<section class="painel"><h2 style="margin-top:0">Ensino Superior: componentes independentes e regra das fases de Gibbs</h2>
    <p>Para um sistema em equilíbrio, sem campos externos: <b>F = C − P + 2</b>, onde F é o número de graus de liberdade (variáveis intensivas independentes, como T, P e composições), C o número de componentes independentes e P o número de fases.</p>
    <ul><li>Água pura com gelo: C = 1, P = 2 → F = 1. Fixada a pressão, a temperatura fica determinada (0 °C a 1 atm).</li>
    <li>Ponto triplo da água: C = 1, P = 3 → F = 0 (invariante: 0,01 °C e 611 Pa).</li>
    <li>Solução de NaCl: as espécies H₂O, Na⁺ e Cl⁻ são três, mas a eletroneutralidade ([Na⁺] = [Cl⁻]) é uma restrição: C = 3 − 1 = 2.</li>
    <li>CaCO₃(s) ⇌ CaO(s) + CO₂(g): N = 3, R = 1 → C = 2; P = 3 → F = 1.</li></ul>
    <div class="cond"><label class="campo">C (componentes independentes)<input type="number" id="gC" min="1" max="10" value="2"></label><label class="campo">P (fases)<input type="number" id="gP" min="1" max="10" value="2"></label></div><p id="gF" aria-live="polite"></p></section>` : ""}
  <section class="painel" id="banco">
    <h2 style="margin-top:0">📚 Banco de sistemas para classificação</h2>
    <p class="dica">O ar acima das amostras não faz parte do sistema (salvo quando o próprio sistema é gasoso). Areia e óleo são materiais com vários componentes reais; aqui contam como um componente cada, e isso é uma simplificação didática.</p>
    <div class="grade" id="bcLista"></div>
    <div id="bcAberto"></div>
  </section>`;
  $("#fcConc", el).innerHTML = CONCEITOS.map(([n, d]) => `<div class="cartao cartao-3d"><span class="emoji" aria-hidden="true" data-m3d="${esc(n)}">🧩</span><b>${n}</b><span>${esc(t(d))}</span><span class="linha">${botaoOuvir(n + ". " + t(d))}<button type="button" class="bt mini" data-g3d="${esc(n)}">🔍 Girar em 3D · RA · RV</button></span></div>`).join("");
  { const abre = n => { const c = CONCEITOS.find(k => k[0] === n); abrirGrande(n, n, t(c[1]), CENAS_FASES); };
    miniaturas($$("[data-m3d]", $("#fcConc", el)).map(x => ({ nome: x.dataset.m3d, el: x })), { mapa: CENAS_FASES }).then(r => { if (!r) $$("[data-g3d]", el).forEach(b => b.hidden = true); else r.lista.forEach(x => { x.cv.style.cursor = "zoom-in"; x.cv.onclick = () => abre(x.nome); }); });
    $$("[data-g3d]", $("#fcConc", el)).forEach(b => b.onclick = () => abre(b.dataset.g3d)); }
  // aberto/fechado/isolado
  let k = 0, acertos = 0;
  const proxAb = () => { if (k >= ABERTO.length) { $("#fcAb", el).innerHTML += `<p class="feedback ok">Você acertou ${acertos} de ${ABERTO.length}.</p>`; pontuar("sistemas-abertos", acertos / ABERTO.length * 30, 30); return; }
    const [txt, cert, exp] = ABERTO[k], ops = ["Aberto", "Fechado", "Isolado"];
    const box = document.createElement("div"); $("#fcAb", el).appendChild(box);
    questao(box, { q: `${k + 1}. ${txt}`, ops, c: ["aberto", "fechado", "isolado"].indexOf(cert), exp, embaralhar: false }, { cat: "fases", aoResponder: c => { acertos += c; k++; proxAb(); } }); };
  proxAb();
  // leite ao microscópio
  const vl = criarVisor($("#fcLeite", el), { altura: 220 }), rl = classificar({ itens: [{ mat: "leite", massa: 103 }], T: 25 });
  vl.atualizar(rl); $("#fcLeiteR", el).innerHTML = `<p><b>${esc(rl.tipo)}</b>: ${rl.nFases} fases (${rl.fases.map(f => esc(f.nome)).join("; ")}).</p>`;
  $("#fcLeiteP", el).onclick = e => { const on = !vl.modoParticulas; vl.particulas(on); e.currentTarget.setAttribute("aria-pressed", String(on)); };
  if (ehSuperior()) { const g = () => { const C = +$("#gC", el).value, Pp = +$("#gP", el).value, F = C - Pp + 2; $("#gF", el).innerHTML = F < 0 ? "F negativo: essa combinação não pode estar em equilíbrio." : `F = ${C} − ${Pp} + 2 = <b>${F}</b> grau(s) de liberdade.`; }; $("#gC", el).oninput = $("#gP", el).oninput = g; g(); }
  // banco
  const todos = [...SISTEMAS, ...P.sistemas.map((s, i) => ({ id: "meu" + i, nome: s.nome, itens: s.itens.map(x => [x.mat, x.massa]), T: s.T, P: s.P, fechado: s.fechado, gas: s.gas, meu: true }))];
  $("#bcLista", el).innerHTML = todos.map(s => { const a = P.ativ["sistema:" + s.id]; return `<button type="button" class="cartao" data-s="${s.id}" style="text-align:left;cursor:pointer;font:inherit"><b>${esc(s.nome)}</b><span>${s.meu ? "Meu sistema" : `T = ${s.T} °C${s.P && s.P !== 1 ? `, P = ${String(s.P).replace(".", ",")} atm` : ""}`}</span>${a ? `<em class="selo">${a.p} pts</em>` : ""}</button>`; }).join("");
  let vb = null;
  $$("[data-s]", el).forEach(b => b.onclick = () => {
    const s = todos.find(x => x.id === b.dataset.s), cfg = cfgDe(s), r = classificar(cfg);
    $("#bcAberto", el).innerHTML = `<div class="painel" style="margin-top:1rem"><h3 style="margin-top:0">${esc(s.nome)}</h3>${s.cond ? `<p class="dica">Condições: ${esc(s.cond)}.</p>` : ""}
      <div class="duas"><div id="bcVisor"></div><div><div class="linha"><button type="button" class="bt mini" id="bcPart" aria-pressed="false">⚛️ Ver partículas</button>
      <a class="bt mini" href="#/mixbuilder/${s.itens.map(([m, q]) => `${m}:${q}`).join(",")}/T=${s.T};P=${s.P ?? 1};f=${s.fechado ? 1 : 0}">Abrir no MixBuilder</a></div>${r.avisos.map(a => `<p class="nota">${esc(a)}</p>`).join("")}</div></div><div id="bcFC"></div></div>`;
    if (vb) vb.parar(); vb = criarVisor($("#bcVisor", el), { altura: 260 }); vb.atualizar(r);
    $("#bcPart", el).onclick = e => { const on = !vb.modoParticulas; vb.particulas(on); e.currentTarget.setAttribute("aria-pressed", String(on)); };
    fasecheck($("#bcFC", el), r, { itens: cfg.itens, id: "sistema:" + s.id, titulo: "FaseCheck: " + s.nome, aoTerminar: () => { if (s.esperado) $("#bcFC", el).insertAdjacentHTML("beforeend", `<p class="revisao">Referência do banco: ${s.esperado[0]} fase(s) e ${s.esperado[1]} componente(s) considerados.</p>`); } });
    $("#bcAberto", el).scrollIntoView({ behavior: "smooth" });
  });
  return { desmontar(){ vl.parar(); if (vb) vb.parar(); } };
}
