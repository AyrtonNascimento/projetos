/* =========================================================
   Dominó Inorgânico · dados do Laboratório 3D (versão 5.0)
   Puro: roda no navegador e no Node (os testes conferem tudo).
   · ENSAIOS: como cada uma das 28 substâncias se comporta na água (solubilidade, pH aproximado,
     condutividade, reação), em solução de cerca de 0,1 mol/L a 25 °C, ou saturada quando é pouco solúvel.
     Valores de livro didático, arredondados: servem para comparar, não para laudo.
   · EXPERIMENTOS: dissociação, ionização, neutralização e óxido + água, em etapas. Os mesmos átomos
     aparecem em todas as etapas (nada surge nem some) e a soma das cargas é sempre zero.
   · layoutMesa: posição das peças da mesa 3D (corrente em zigue-zague).
   · CARTOES: número do marcador de RA de cada substância (não reordenar: cartões já impressos usam estes números).
   ========================================================= */
import { PECAS, COMPOSTOS } from "./dados.js?v=20261226m";

/* ---------- ensaios na bancada ----------
   sol: "solúvel" | "pouco solúvel" | "insolúvel" | "reage"   ph: pH aproximado   luz: condutividade 0 (apagada) a 3 (forte)
   ions: o que fica na água   obs: o que se vê e por quê   solido: cor do sólido que sobra no fundo (pouco solúvel)   tom: cor própria da solução */
export const ENSAIOS = {
  HCl:       { sol: "solúvel", ph: 1.0, luz: 3, ions: "HCl + H₂O → H₃O⁺ + Cl⁻", obs: "Ácido forte: em água, praticamente todas as moléculas se ionizam. Muitos íons: a lâmpada acende forte." },
  HI:        { sol: "solúvel", ph: 1.0, luz: 3, ions: "HI + H₂O → H₃O⁺ + I⁻", obs: "Ácido forte: ioniza-se totalmente. A solução conduz muito bem." },
  HNO3:      { sol: "solúvel", ph: 1.0, luz: 3, ions: "HNO₃ + H₂O → H₃O⁺ + NO₃⁻", obs: "Oxiácido forte: ioniza-se totalmente. A solução conduz muito bem." },
  H2SO4:     { sol: "solúvel", ph: 1.0, luz: 3, ions: "H₂SO₄ + 2 H₂O → 2 H₃O⁺ + SO₄²⁻", obs: "Diácido forte. Na diluição, coloque sempre o ácido na água, nunca a água no ácido: libera muito calor." },
  HF:        { sol: "solúvel", ph: 2.1, luz: 1, ions: "HF + H₂O ⇌ H₃O⁺ + F⁻", obs: "Ácido fraco: só uma parte das moléculas se ioniza. Poucos íons: a lâmpada acende fraca. Corrói o vidro: na prática, usa-se frasco de plástico." },
  HCN:       { sol: "solúvel", ph: 5.1, luz: 1, ions: "HCN + H₂O ⇌ H₃O⁺ + CN⁻", obs: "Ácido muito fraco: quase não se ioniza (pH perto de 5). Altamente tóxico: este ensaio existe só no laboratório virtual." },
  H3PO4:     { sol: "solúvel", ph: 1.6, luz: 2, ions: "H₃PO₄ + H₂O ⇌ H₃O⁺ + H₂PO₄⁻", obs: "Ácido moderado: a primeira ionização é parcial. Conduz, mas menos que o HCl." },
  NaOH:      { sol: "solúvel", ph: 13.0, luz: 3, ions: "NaOH → Na⁺ + OH⁻", obs: "Base forte: em água, dissocia-se totalmente. A dissolução esquenta o béquer." },
  KOH:       { sol: "solúvel", ph: 13.0, luz: 3, ions: "KOH → K⁺ + OH⁻", obs: "Base forte e muito solúvel. Conduz muito bem." },
  "Ba(OH)2": { sol: "solúvel", ph: 13.3, luz: 3, ions: "Ba(OH)₂ → Ba²⁺ + 2 OH⁻", obs: "Base forte: cada fórmula libera 2 OH⁻, por isso o pH fica um pouco acima do da soda cáustica na mesma concentração." },
  NH4OH:     { sol: "solúvel", ph: 11.1, luz: 1, ions: "NH₃ + H₂O ⇌ NH₄⁺ + OH⁻", obs: "Base fraca: a amônia dissolvida forma poucos íons. pH básico, lâmpada fraca. Cheiro forte: use a capela." },
  "Al(OH)3": { sol: "insolúvel", ph: 7.0, luz: 0, ions: "quase nada se dissolve", solido: 0xf4f4f0, obs: "Fica um pó branco no fundo: quase não libera OH⁻ na água, então o indicador não muda. Mesmo assim é base (e anfótera): neutraliza ácidos, como no antiácido." },
  "Be(OH)2": { sol: "insolúvel", ph: 7.0, luz: 0, ions: "quase nada se dissolve", solido: 0xf4f4f0, obs: "Sólido branco no fundo, sem mudar o indicador. É base anfótera: reage com ácidos e com bases fortes. Tóxico: só virtual." },
  "Pb(OH)4": { sol: "insolúvel", ph: 7.0, luz: 0, ions: "quase nada se dissolve", solido: 0x6b4f2a, obs: "Não existe como composto definido: na prática, o chumbo(IV) aparece como PbO₂ hidratado, um sólido marrom que não se dissolve. Chumbo é tóxico: só virtual." },
  FeI3:      { sol: "reage", ph: 2.0, luz: 3, tom: 0x9a5b1f, ions: "2 Fe³⁺ + 2 I⁻ → 2 Fe²⁺ + I₂ (a água fica castanha)", obs: "O FeI₃ não é estável: o Fe³⁺ oxida o I⁻ e aparece I₂ (cor castanha). O Fe³⁺ também deixa a água ácida (hidrólise). A peça mantém a fórmula do jogo original." },
  NaCl:      { sol: "solúvel", ph: 7.0, luz: 3, ions: "NaCl → Na⁺ + Cl⁻", obs: "Sal neutro: dissocia-se na água sem mudar o pH. Os íons livres fazem a lâmpada acender forte." },
  KCl:       { sol: "solúvel", ph: 7.0, luz: 3, ions: "KCl → K⁺ + Cl⁻", obs: "Sal neutro, solúvel: conduz bem e não muda o pH." },
  NaNO3:     { sol: "solúvel", ph: 7.0, luz: 3, ions: "NaNO₃ → Na⁺ + NO₃⁻", obs: "Sal neutro, solúvel: conduz bem e não muda o pH." },
  MgSO4:     { sol: "solúvel", ph: 7.0, luz: 2, ions: "MgSO₄ → Mg²⁺ + SO₄²⁻", obs: "Sal (sal de Epsom) solúvel: conduz e mantém o pH perto de 7." },
  Na2CO3:    { sol: "solúvel", ph: 11.6, luz: 3, ions: "Na₂CO₃ → 2 Na⁺ + CO₃²⁻ ;  CO₃²⁻ + H₂O ⇌ HCO₃⁻ + OH⁻", obs: "É sal, mas a solução fica básica: o carbonato reage com a água e forma OH⁻ (hidrólise). Por isso a barrilha corrige a acidez da água das piscinas." },
  CaCO3:     { sol: "insolúvel", ph: 9.9, luz: 0, ions: "pouquíssimo se dissolve", solido: 0xfafaf7, obs: "O calcário quase não se dissolve: fica no fundo. A pequena parte dissolvida deixa a água levemente básica. Com ácido, faz espuma (libera CO₂)." },
  SO3:       { sol: "reage", ph: 1.0, luz: 3, ions: "SO₃ + H₂O → H₂SO₄ ;  H₂SO₄ + 2 H₂O → 2 H₃O⁺ + SO₄²⁻", obs: "Óxido ácido: reage com a água e forma ácido sulfúrico. A reação é violenta: na escola, só no laboratório virtual. É uma das causas da chuva ácida." },
  CO2:       { sol: "reage", ph: 4.0, luz: 1, ions: "CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻", obs: "Óxido ácido: parte do gás reage com a água e forma ácido carbônico, que é fraco. É o que deixa a água com gás levemente ácida." },
  Na2O:      { sol: "reage", ph: 13.0, luz: 3, ions: "Na₂O + H₂O → 2 NaOH → 2 Na⁺ + 2 OH⁻", obs: "Óxido básico: reage com a água e forma soda cáustica. O pH vai lá em cima." },
  CaO:       { sol: "reage", ph: 12.4, luz: 2, solido: 0xf2f0e8, ions: "CaO + H₂O → Ca(OH)₂ ;  Ca(OH)₂ ⇌ Ca²⁺ + 2 OH⁻", obs: "Óxido básico (cal viva): reage com a água, esquenta e forma Ca(OH)₂, pouco solúvel. Sobra sólido branco e a solução fica bem básica." },
  MgO:       { sol: "pouco solúvel", ph: 10.4, luz: 1, solido: 0xf6f6f2, ions: "MgO + H₂O → Mg(OH)₂ (pouco)", obs: "Óxido básico: reage devagar e forma um pouco de Mg(OH)₂, o leite de magnésia. A solução fica básica e conduz pouco." },
  FeO:       { sol: "insolúvel", ph: 7.0, luz: 0, solido: 0x1f1f1f, ions: "não se dissolve", obs: "Pó preto que não se dissolve nem reage com a água: o indicador não muda. É óxido básico: reage com ácidos, formando sal de ferro(II) e água." },
  ZnO:       { sol: "insolúvel", ph: 7.0, luz: 0, solido: 0xfbfbf8, ions: "não se dissolve", obs: "Pó branco que não se dissolve: o indicador não muda. É óxido anfótero: reage com ácidos e com bases fortes. Está no protetor solar." }
};
export const FORMULAS_LAB = Object.keys(ENSAIOS);
export const LUZ_TXT = ["apagada: quase não há íons livres", "acende fraca: poucos íons livres", "acende média: íons em quantidade moderada", "acende forte: muitos íons livres"];
export const caraterPH = ph => (ph < 6.5 ? "ácido" : ph > 7.5 ? "básico" : "neutro");
export const phTxt = ph => ph.toFixed(1).replace(".", ",");

/* ensaios disponíveis na bancada */
export const TESTES = [
  { id: "fenolftaleina", nome: "Fenolftaleína", ind: "Fenolftaleína", icone: "💧" },
  { id: "tornassol", nome: "Papel de tornassol", ind: "Papel de tornassol", icone: "📄" },
  { id: "bromotimol", nome: "Azul de bromotimol", ind: "Azul de bromotimol", icone: "💧" },
  { id: "repolho", nome: "Extrato de repolho roxo", ind: "Extrato de repolho roxo", icone: "🥬" },
  { id: "phmetro", nome: "pHmetro", icone: "📟" },
  { id: "condutividade", nome: "Condutividade (lâmpada)", icone: "💡" }
];

/* explicação da função depois dos ensaios (o pH sozinho não decide a função: o CO₂ deixa a água ácida e é óxido) */
export function conclusao(f) {
  const c = COMPOSTOS[f], e = ENSAIOS[f], car = caraterPH(e.ph);
  const ev = `Na água, ${e.sol === "reage" ? "a substância reagiu" : e.sol === "solúvel" ? "a substância dissolveu" : "a substância quase não dissolveu"}; o meio ficou ${car} (pH ≈ ${phTxt(e.ph)}) e a lâmpada ${LUZ_TXT[e.luz].split(":")[0]}.`;
  const regra = { acido: "É ácido: começa com H e, em água, libera H⁺ (forma H₃O⁺).", base: "É base: metal (ou NH₄⁺) com o grupo OH; libera OH⁻ quando se dissolve.",
    sal: "É sal: cátion de uma base com ânion de um ácido (não começa com H nem termina em OH).", oxido: "É óxido: só dois elementos, e um deles é o oxigênio." }[c.funcao];
  const alerta = c.funcao === "oxido" && car !== "neutro" ? ` O caráter ${car} vem do produto da reação com a água, não do óxido em si.`
    : c.funcao === "sal" && car !== "neutro" ? ` Mesmo sendo sal, a solução ficou ${car}: o íon reage com a água (hidrólise).`
    : c.funcao === "base" && car === "neutro" ? " A base quase não se dissolve, por isso o indicador não muda; com um ácido, ela reage." : "";
  return `${ev} ${regra}${alerta}`;
}

/* ---------- experimentos em etapas ----------
   Cada experimento tem os átomos fixos e, em cada etapa: posições (pos), ligações [i, j, ordem] (0 = atração, linha fina),
   cargas {i: q} e rótulos [{ i, txt }]. A animação passa de uma etapa para a outra. */
const ag = (o, ang, l = 0.78) => {                     // água: O no ponto o, os dois H abertos 105° em torno do ângulo ang (graus)
  const r = g => [o[0] + l * Math.cos(g * Math.PI / 180), o[1] + l * Math.sin(g * Math.PI / 180), o[2] || 0];
  return [o, r(ang + 52.5), r(ang - 52.5)];
};
const AG_LIG = b => [[b, b + 1, 1], [b, b + 2, 1]];
const longe = (n, raio, z = 0, a0 = 0) => Array.from({ length: n }, (_, k) => { const a = a0 + k * 2 * Math.PI / n; return [raio * Math.cos(a), raio * Math.sin(a), z + (k % 2 ? 0.5 : -0.5)]; });
const dirDe = (de, para) => Math.atan2(para[1] - de[1], para[0] - de[0]) * 180 / Math.PI;

function expNaCl() {
  const atomos = [], D = 1.25;
  // 8 íons: cubo 2 × 2 × 2 (Na e Cl alternados)
  const cubo = [];
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) { const na = (x + y + z) % 2 === 0; atomos.push({ el: na ? "Na" : "Cl" }); cubo.push([(x - 0.5) * D, (y - 0.5) * D, (z - 0.5) * D]); }
  const ions = [0, 1, 2, 3, 4, 5, 6, 7], q = {}; ions.forEach(i => { q[i] = atomos[i].el === "Na" ? 1 : -1; });
  const contato = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (Math.abs(Math.hypot(...cubo[i].map((v, k) => v - cubo[j][k])) - D) < 1e-6) contato.push([i, j, 0]);
  // 6 moléculas de água
  for (let k = 0; k < 6; k++) atomos.push({ el: "O" }, { el: "H" }, { el: "H" });
  const aguas = k => 8 + 3 * k, ligAg = []; for (let k = 0; k < 6; k++) ligAg.push(...AG_LIG(aguas(k)));
  const posLonge = longe(6, 4.6).flatMap((c, k) => ag(c, k * 60 + 180));
  // etapa 2: cada água encosta num íon da superfície (O para o Na⁺, H para o Cl⁻)
  const alvo = [0, 3, 5, 6, 1, 2];                       // índices de íons
  const perto = alvo.flatMap(i => { const c = cubo[i], d = Math.hypot(...c), u = c.map(v => v / d), o = u.map((v, k) => c[k] + v * 1.15);
    const na = atomos[i].el === "Na", ang = dirDe(o, c) + (na ? 180 : 0);
    return na ? ag(o, ang) : ag(u.map((v, k) => c[k] + v * 1.55), dirDe(u.map((v, k) => c[k] + v * 1.55), c)); });
  // etapa 3: íons espalhados na água, cada um cercado pela sua água
  const livre = longe(8, 3.6, 0, Math.PI / 8);
  const ionsFim = ions.map(i => livre[i]);
  const aguaFim = alvo.flatMap((i) => { const c = ionsFim[i], na = atomos[i].el === "Na", u = [c[0] / Math.hypot(c[0], c[1]), c[1] / Math.hypot(c[0], c[1])];
    if (na) { const o = [c[0] + u[0] * 1.15, c[1] + u[1] * 1.15, c[2]]; return ag(o, dirDe(o, c) + 180); }
    const o = [c[0] + u[0] * 1.6, c[1] + u[1] * 1.6, c[2]]; return ag(o, dirDe(o, c)); });
  return { id: "nacl", titulo: "Dissociação do NaCl na água", eq: "NaCl(s) → Na⁺(aq) + Cl⁻(aq)", tipo: "Dissociação iônica (sal)", atomos,
    etapas: [
      { titulo: "O cristal na água", texto: "O sal é um cristal de íons Na⁺ e Cl⁻ presos uns aos outros pela atração entre cargas opostas. As moléculas de água estão em volta.", pos: [...cubo, ...posLonge], lig: [...contato, ...ligAg], q, rot: [{ i: 0, txt: "NaCl(s)" }] },
      { titulo: "A água puxa os íons", texto: "A água é polar: o lado do oxigênio (parcialmente negativo) se volta para o Na⁺ e os hidrogênios (parcialmente positivos) para o Cl⁻.", pos: [...cubo, ...perto], lig: [...contato, ...ligAg], q, rot: [] },
      { titulo: "Íons livres e hidratados", texto: "Os íons se soltam do cristal e ficam cercados de água. Nenhuma ligação foi feita com a água: o sal só se separou em íons. Íons livres conduzem corrente elétrica.", pos: [...ionsFim, ...aguaFim], lig: ligAg, q,
        rot: ions.map(i => ({ i, txt: atomos[i].el === "Na" ? "Na⁺" : "Cl⁻" })) }
    ] };
}

function expHCl() {
  const atomos = [{ el: "H" }, { el: "Cl" }, { el: "O" }, { el: "H" }, { el: "H" }, { el: "O" }, { el: "H" }, { el: "H" }, { el: "O" }, { el: "H" }, { el: "H" }];
  const esp = [...ag([-1.2, 3.1, -0.6], 250), ...ag([2.2, -3, 0.6], 80)], ligEsp = [...AG_LIG(5), ...AG_LIG(8)];
  const p0 = [[-2.2, 0, 0], [-3.5, 0, 0], ...ag([1.9, 0, 0], 0), ...esp];
  const p1 = [[-0.55, 0, 0], [-1.85, 0, 0], ...ag([0.55, 0, 0], 0), ...esp];
  const o = [1.0, 0, 0], h3 = [[o[0] + 0.55, o[1] + 0.73, -0.25], [o[0] + 0.55, o[1] - 0.73, -0.25], [o[0] - 0.9, 0, 0.3]];
  const p2 = [h3[2], [-3.4, 0, 0], o, h3[0], h3[1], ...esp];
  return { id: "hcl", titulo: "Ionização do HCl na água", eq: "HCl + H₂O → H₃O⁺ + Cl⁻", tipo: "Ionização (ácido)", atomos,
    etapas: [
      { titulo: "Molécula de HCl e água", texto: "O HCl é uma molécula: H e Cl compartilham elétrons (ligação covalente). Ainda não há íons.", pos: p0, lig: [[0, 1, 1], [2, 3, 1], [2, 4, 1], ...ligEsp], q: {}, rot: [{ i: 1, txt: "HCl" }, { i: 2, txt: "H₂O" }] },
      { titulo: "O H do ácido encosta no oxigênio", texto: "O oxigênio da água atrai o hidrogênio do HCl, que está parcialmente positivo.", pos: p1, lig: [[0, 1, 1], [0, 2, 0], [2, 3, 1], [2, 4, 1], ...ligEsp], q: {}, rot: [] },
      { titulo: "Íons formados: H₃O⁺ e Cl⁻", texto: "O H⁺ passa para a água e forma o hidrônio H₃O⁺; o cloro fica com os elétrons da ligação e vira Cl⁻. Isso é ionização: os íons nascem na reação com a água. É o H₃O⁺ que torna o meio ácido.",
        pos: p2, lig: [[2, 0, 1], [2, 3, 1], [2, 4, 1], ...ligEsp], q: { 1: -1, 2: 1 }, rot: [{ i: 2, txt: "H₃O⁺" }, { i: 1, txt: "Cl⁻" }] }
    ] };
}

function expNaOH() {
  const atomos = [{ el: "Na" }, { el: "O" }, { el: "H" }, { el: "Na" }, { el: "O" }, { el: "H" }];
  for (let k = 0; k < 4; k++) atomos.push({ el: "O" }, { el: "H" }, { el: "H" });
  const q = { 0: 1, 1: -1, 3: 1, 4: -1 }, ligOH = [[1, 2, 1], [4, 5, 1]], ligAg = [6, 9, 12, 15].flatMap(AG_LIG);
  const s0 = [[-0.65, 0.6, 0], [0.65, 0.6, 0], [1.6, 0.6, 0], [0.65, -0.6, 0], [-0.65, -0.6, 0], [-1.6, -0.6, 0]];
  const ag0 = longe(4, 4.4, 0, Math.PI / 4).flatMap((c, k) => ag(c, k * 90 + 225));
  const fim = [[-3.2, 1.6, 0], [1.4, 2.6, 0], [2.3, 2.9, 0], [3.0, -1.4, 0], [-1.2, -2.8, 0], [-2.1, -3.1, 0]];
  const agPerto = [...ag([-0.6, 0.6 + 1.05, 0], 90), ...ag([0.65, -1.7, 0], -90), ...ag([2.1, -0.2, 0.6], -40), ...ag([-2.0, 0.5, 0.6], 150)];
  const agFim = [...ag([-3.2, 2.75, 0], 90), ...ag([3.0, -2.55, 0], -90), ...ag([0.1, 3.5, 0.5], 80), ...ag([-0.1, -3.9, 0.5], -110)];
  return { id: "naoh", titulo: "Dissociação do NaOH na água", eq: "NaOH(s) → Na⁺(aq) + OH⁻(aq)", tipo: "Dissociação iônica (base)", atomos,
    etapas: [
      { titulo: "Soda cáustica sólida", texto: "O NaOH sólido é formado por íons Na⁺ e OH⁻ presos no cristal. Dentro do OH⁻, O e H estão ligados por covalência.", pos: [...s0, ...ag0], lig: [...ligOH, [0, 1, 0], [3, 4, 0], [0, 4, 0], [1, 3, 0], ...ligAg], q, rot: [{ i: 0, txt: "NaOH(s)" }] },
      { titulo: "A água envolve os íons", texto: "As moléculas de água se orientam: o oxigênio para o Na⁺, os hidrogênios para o OH⁻.", pos: [...s0, ...agPerto], lig: [...ligOH, [0, 1, 0], [3, 4, 0], [0, 4, 0], [1, 3, 0], ...ligAg], q, rot: [] },
      { titulo: "Na⁺ e OH⁻ livres", texto: "Os íons se separam. O OH⁻ livre é o que deixa o meio básico: a fenolftaleína fica rosa. A ligação O–H não se quebra.", pos: [...fim, ...agFim], lig: [...ligOH, ...ligAg], q, rot: [{ i: 0, txt: "Na⁺" }, { i: 3, txt: "Na⁺" }, { i: 1, txt: "OH⁻" }, { i: 4, txt: "OH⁻" }] }
    ] };
}

function expNeutra() {
  // 0 O(H₃O⁺) 1 H 2 H 3 H · 4 Cl⁻ · 5 Na⁺ · 6 O(OH⁻) 7 H
  const atomos = [{ el: "O" }, { el: "H" }, { el: "H" }, { el: "H" }, { el: "Cl" }, { el: "Na" }, { el: "O" }, { el: "H" }];
  const h3o = (o, dir) => { const r = g => [o[0] + 0.82 * Math.cos(g * Math.PI / 180), o[1] + 0.82 * Math.sin(g * Math.PI / 180), (g % 7) / 20]; return [o, r(dir), r(dir + 120), r(dir - 120)]; };
  const p0 = [...h3o([-2.4, 1.0, 0], 0), [-2.6, -2.2, 0], [2.8, -2.2, 0], [2.6, 1.0, 0], [3.4, 1.0, 0]];
  const p1 = [...h3o([-1.0, 0.8, 0], 0), [-3.4, -2.4, 0], [3.4, -2.4, 0], [0.8, 0.8, 0], [1.6, 0.9, 0]];
  const o1 = [-1.25, 0.8, 0], o2 = [1.1, 0.8, 0];
  const p2 = [o1, [o1[0] - 0.5, o1[1] + 0.62, 0.1], [o1[0] - 0.5, o1[1] - 0.62, -0.1], [o2[0] - 0.78, o2[1], 0], [-3.6, -2.5, 0], [3.6, -2.5, 0], o2, [o2[0] + 0.5, o2[1] + 0.62, 0]];
  const L0 = [[0, 1, 1], [0, 2, 1], [0, 3, 1], [6, 7, 1]];
  return { id: "neutra", titulo: "Neutralização: HCl + NaOH", eq: "H₃O⁺ + OH⁻ → 2 H₂O   (HCl + NaOH → NaCl + H₂O)", tipo: "Neutralização (ácido + base)", atomos,
    etapas: [
      { titulo: "Ácido e base misturados", texto: "Na mistura há H₃O⁺ e Cl⁻ (do ácido) e Na⁺ e OH⁻ (da base).", pos: p0, lig: L0, q: { 0: 1, 4: -1, 5: 1, 6: -1 }, rot: [{ i: 0, txt: "H₃O⁺" }, { i: 4, txt: "Cl⁻" }, { i: 5, txt: "Na⁺" }, { i: 6, txt: "OH⁻" }] },
      { titulo: "H₃O⁺ encontra OH⁻", texto: "As cargas opostas se atraem: o H₃O⁺ passa um H⁺ para o OH⁻.", pos: p1, lig: [...L0, [3, 6, 0]], q: { 0: 1, 4: -1, 5: 1, 6: -1 }, rot: [] },
      { titulo: "Formou água; Na⁺ e Cl⁻ ficaram", texto: "Nasceram duas moléculas de água. O Na⁺ e o Cl⁻ não reagiram: ficam soltos na água, e isso é o sal NaCl dissolvido. Ácido + base → sal + água.",
        pos: p2, lig: [[0, 1, 1], [0, 2, 1], [6, 3, 1], [6, 7, 1]], q: { 4: -1, 5: 1 }, rot: [{ i: 0, txt: "H₂O" }, { i: 6, txt: "H₂O" }, { i: 5, txt: "Na⁺" }, { i: 4, txt: "Cl⁻" }] }
    ] };
}

function expCO2() {
  // 0 C 1 Oa 2 Ob · 3 Ow 4 H1 5 H2
  const atomos = [{ el: "C" }, { el: "O" }, { el: "O" }, { el: "O" }, { el: "H" }, { el: "H" }];
  const p0 = [[-2.2, 0, 0], [-2.2, 1.18, 0], [-2.2, -1.18, 0], ...ag([2.2, 0, 0], 0)];
  const p1 = [[-0.6, 0, 0], [-0.6, 1.18, 0], [-0.6, -1.18, 0], ...ag([0.75, 0, 0], 0)];
  const p2 = [[0, 0, 0], [0, 1.22, 0], [1.06, -0.62, 0], [-1.06, -0.62, 0], [1.92, -0.2, 0], [-1.92, -0.2, 0]];
  const p2b = [p2[0], p2[1], p2[2], p2[3], p2[5], p2[4]];   // H1 fica no Ow, H2 vai para o Ob
  return { id: "co2", titulo: "Óxido ácido na água: CO₂ + H₂O", eq: "CO₂ + H₂O ⇌ H₂CO₃", tipo: "Óxido + água → ácido", atomos,
    etapas: [
      { titulo: "Gás carbônico e água", texto: "O CO₂ é um óxido: só carbono e oxigênio, com duas ligações duplas (O=C=O).", pos: p0, lig: [[0, 1, 2], [0, 2, 2], [3, 4, 1], [3, 5, 1]], q: {}, rot: [{ i: 0, txt: "CO₂" }, { i: 3, txt: "H₂O" }] },
      { titulo: "A água se aproxima do carbono", texto: "O oxigênio da água é atraído pelo carbono, que está parcialmente positivo.", pos: p1, lig: [[0, 1, 2], [0, 2, 2], [3, 4, 1], [3, 5, 1], [0, 3, 0]], q: {}, rot: [] },
      { titulo: "Formou ácido carbônico", texto: "O CO₂ e a água se juntam em H₂CO₃, um ácido fraco. Por isso o CO₂ é um óxido ácido: ele não é ácido, mas forma um ácido com a água. Assim a chuva fica levemente ácida (pH ≈ 5,6).",
        pos: p2b, lig: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [3, 5, 1], [2, 4, 1]], q: {}, rot: [{ i: 0, txt: "H₂CO₃" }] }
    ] };
}

export const EXPERIMENTOS = [expNaCl(), expHCl(), expNaOH(), expNeutra(), expCO2()];
export const experimento = id => EXPERIMENTOS.find(e => e.id === id);

/* ---------- mesa 3D: corrente em zigue-zague ----------
   cada peça mede 2 × 1 (unidades); porLinha peças por fileira; devolve { x, z, giro } centrados */
export function layoutMesa(n, porLinha = 7) {
  const L = 2.12, F = 1.5, linhas = Math.ceil(n / porLinha) || 1, out = [];
  for (let i = 0; i < n; i++) {
    const lin = Math.floor(i / porLinha), col = i % porLinha, ida = lin % 2 === 0;
    const k = ida ? col : porLinha - 1 - col, naLinha = Math.min(porLinha, n - lin * porLinha);
    const desloc = linhas === 1 ? (porLinha - naLinha) / 2 : 0;
    out.push({ x: (k + desloc - (porLinha - 1) / 2) * L, z: (lin - (linhas - 1) / 2) * F, giro: ida ? 0 : Math.PI, linha: lin });
  }
  return out;
}

/* ---------- cartões impressos ---------- */
export const CARTOES = PECAS.map(p => p.formula);           // marcador n = substância da peça n + 1
export const marcadorDe = f => CARTOES.indexOf(f);
export const formulaDoMarcador = n => CARTOES[n];
