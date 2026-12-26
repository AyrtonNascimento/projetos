/* =========================================================
   Dominó Inorgânico · banco de questões do Quiz inorgânico (versão 2.0)
   Cada questão: { id, tema, nivel (1 a 5), tipo, enunciado, alternativas: [{ t, porque }], correta, fonte }
   tipo: "multipla" | "vf" | "associacao" ({ pares: [[formula, funcao], …] }).
   As geradas saem dos dados das peças; as autorais foram escritas pelo GEPTEC para este jogo.
   Toda alternativa tem a sua justificativa (certa ou errada).
   ========================================================= */
import { FUNCOES, ORDEM_FUNCOES, COMPOSTOS, PECAS, ELEMENTOS } from "./dados.js?v=20261226b";
import * as M from "./motor.js?v=20261226b";
import { nox, noxTxt, neutralizar, ACIDOS_NEUTRALIZACAO, BASES_NEUTRALIZACAO, formulaIonica, CATIONS, ANIONS, cargaTxt, bonitaIon, bonitaEq } from "./quimica.js?v=20261226b";

export const NIVEIS = {
  1: { nome: "Explorador Químico", desc: "Identificar as quatro funções, com dicas." },
  2: { nome: "Aprendiz Inorgânico", desc: "Classificar sem dicas e reconhecer os elementos." },
  3: { nome: "Estrategista Químico", desc: "Nomenclatura, sequências do dominó e pontos químicos." },
  4: { nome: "Especialista Inorgânico", desc: "Propriedades, aplicações, reações e tipos de óxidos." },
  5: { nome: "Mestre da Química", desc: "Número de oxidação, balanceamento e situações-problema." }
};
export const TEMAS = {
  funcoes: "Funções inorgânicas", nomenclatura: "Nomenclatura", elementos: "Elementos e fórmulas", pontos: "Pontos químicos (Z)",
  sequencias: "Sequências do dominó", propriedades: "Propriedades e aplicações", reacoes: "Reações e neutralização", nox: "Número de oxidação", ph: "pH e indicadores"
};

const B = M.bonita, nomeF = f => FUNCOES[f].nome.toLowerCase(), art = f => (f === "base" ? "uma" : "um");
const PRECISA = {
  acido: "um ácido de Arrhenius começa com H ligado a um ametal ou a um ânion e libera H⁺ em água",
  base: "uma base de Arrhenius tem o grupo OH ligado a um metal (ou ao NH₄⁺) e libera OH⁻ em água",
  sal: "um sal tem um cátion diferente de H⁺ e um ânion diferente de OH⁻ e de O²⁻",
  oxido: "um óxido é binário (dois elementos), com o oxigênio como o mais eletronegativo"
};
/* sorteio repetível, para o banco ser o mesmo em todo aparelho */
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
let R = rng(20261226);
const emb = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
/* monta a questão: embaralha as alternativas e guarda o índice da certa */
function q(base, certa, erradas) {
  const alts = emb([{ ...certa, ok: true }, ...erradas]);
  return { ...base, alternativas: alts.map(({ t, porque }) => ({ t, porque })), correta: alts.findIndex(a => a.ok) };
}
const FORMULAS = Object.keys(COMPOSTOS);
const daFuncao = f => FORMULAS.filter(k => COMPOSTOS[k].funcao === f);

export function gerarBanco() {
  R = rng(20261226); // mesma semente a cada chamada: o banco sai sempre igual
  const out = [];
  let n = 0; const id = p => `${p}${++n}`;
  for (const k of FORMULAS) {
    const c = COMPOSTOS[k];
    // 1 e 2: classificação (no nível 1 a questão mostra uma dica)
    for (const nivel of [1, 2]) out.push(q({ id: id("cl"), funcao: c.funcao, formula: k, tema: "funcoes", nivel, tipo: "multipla", fonte: "Gerada a partir das peças",
      enunciado: `Qual é a função inorgânica de <b>${B(k)}</b>?`, dica: nivel === 1 ? `Lembre: ${PRECISA[c.funcao]}.` : null },
      { t: FUNCOES[c.funcao].nome, porque: `Certo: ${c.porque}` },
      ORDEM_FUNCOES.filter(f => f !== c.funcao).map(f => ({ t: FUNCOES[f].nome, porque: `Não: ${PRECISA[f]}, e ${B(k)} não segue esse padrão. ${c.porque}` }))));
    // 2: elementos
    const els = Object.keys(M.atomos(k)), nomeEls = l => l.map(e => `${e} (${ELEMENTOS[e].nome})`).join(", ");
    const outrasEls = emb(FORMULAS.filter(x => x !== k).map(x => Object.keys(M.atomos(x))).filter(l => l.sort().join() !== [...els].sort().join()))
      .filter((l, i, a) => a.findIndex(m => m.sort().join() === l.sort().join()) === i).slice(0, 3);
    out.push(q({ id: id("el"), funcao: c.funcao, formula: k, tema: "elementos", nivel: 2, tipo: "multipla", fonte: "Gerada a partir das peças", enunciado: `Quais elementos formam <b>${B(k)}</b>?` },
      { t: nomeEls(els), porque: `Certo: ${B(k)} tem ${els.length} elementos diferentes: ${nomeEls(els)}.` },
      outrasEls.map(l => ({ t: nomeEls(l), porque: `Não: esses são os elementos de outra fórmula. Leia cada letra maiúscula de ${B(k)}: ${els.join(", ")}.` }))));
    // 3: nomenclatura (fórmula → nome e nome → fórmula), distratores da mesma função
    const mesmas = emb(daFuncao(c.funcao).filter(x => x !== k)).slice(0, 3);
    out.push(q({ id: id("nm"), funcao: c.funcao, formula: k, tema: "nomenclatura", nivel: 3, tipo: "multipla", fonte: "Gerada a partir das peças", enunciado: `Qual é o nome de <b>${B(k)}</b>?` },
      { t: c.nome, porque: `Certo: ${B(k)} é ${c.nome.toLowerCase()}${c.usual ? ` (${c.usual})` : ""}.` },
      mesmas.map(x => ({ t: COMPOSTOS[x].nome, porque: `Não: ${COMPOSTOS[x].nome.toLowerCase()} é ${B(x)}.` }))));
    out.push(q({ id: id("fm"), funcao: c.funcao, formula: k, tema: "nomenclatura", nivel: 3, tipo: "multipla", fonte: "Gerada a partir das peças", enunciado: `Qual é a fórmula do <b>${c.nome.toLowerCase()}</b>?` },
      { t: B(k), porque: `Certo: ${c.nome.toLowerCase()} é ${B(k)}.` },
      mesmas.map(x => ({ t: B(x), porque: `Não: ${B(x)} é ${COMPOSTOS[x].nome.toLowerCase()}.` }))));
    // 3: pontos químicos (soma dos Z dos elementos distintos)
    const d = M.detalhePontos(k), certo = M.pontosFormula(k), comAt = M.pontosFormula(k, "atomos");
    const conta = d.map(x => `${x.el} ${x.z}`).join(" + ");
    const errados = [...new Set([comAt, certo + 8, certo - 1, certo + 1, certo + 16].filter(v => v !== certo && v > 0))].slice(0, 3);
    out.push(q({ id: id("pt"), funcao: c.funcao, formula: k, tema: "pontos", nivel: 3, tipo: "multipla", fonte: "Gerada a partir das peças", enunciado: `Pelo critério "soma dos Z dos elementos", quantos pontos vale a fórmula <b>${B(k)}</b>?` },
      { t: String(certo), porque: `Certo: ${conta} = ${certo}.` },
      errados.map(v => ({ t: String(v), porque: v === comAt ? `Não: ${v} é a soma com os índices (outro critério). Pelos elementos distintos: ${conta} = ${certo}.` : `Não: some o Z de cada elemento uma vez: ${conta} = ${certo}.` }))));
    // 5: NOX do elemento central
    const nx = nox(k);
    const centro = nx && Object.keys(M.atomos(k)).find(el => !["H", "O", "Na", "K", "Mg", "Ca", "Ba", "Be", "Zn", "Al"].includes(el));
    if (nx && centro) {
      const v = nx[centro], cand = [...new Set([v - 2, v + 2, -v, v - 1, v + 1].filter(x => x !== v && Math.abs(x) <= 8))].slice(0, 3);
      const soma = Object.entries(M.atomos(k)).map(([el, m]) => `${m > 1 ? m + "×" : ""}(${noxTxt(nx[el])})`).join(" + ");
      out.push(q({ id: id("nx"), funcao: c.funcao, formula: k, tema: "nox", nivel: 5, tipo: "multipla", fonte: "Gerada a partir das peças", enunciado: `Qual é o número de oxidação (NOX) do <b>${centro}</b> em <b>${B(k)}</b>?` },
        { t: noxTxt(v), porque: `Certo: num composto neutro, a soma dos NOX é zero: ${soma} = 0, com ${centro} = ${noxTxt(v)}.` },
        cand.map(x => ({ t: noxTxt(x), porque: `Não: use H = +1, O = −2 e a soma zero: ${soma} = 0, então ${centro} = ${noxTxt(v)}.` }))));
    }
  }
  // 3: sequências do dominó
  for (const f of ORDEM_FUNCOES) {
    for (let i = 0; i < 3; i++) {
      const boa = emb(PECAS.filter(p => M.funcaoDe(p.formula) === f))[0], mas = emb(PECAS.filter(p => M.funcaoDe(p.formula) !== f)).slice(0, 3);
      const nomeP = p => `[${FUNCOES[p.rotulo].nome} | ${B(p.formula)}]`;
      out.push(q({ id: id("sq"), tema: "sequencias", nivel: 3, tipo: "multipla", fonte: "Gerada a partir das peças", enunciado: `A ponta da mesa mostra <b>${FUNCOES[f].nome}</b>. Qual peça encaixa nela?` },
        { t: nomeP(boa), porque: `Certo: ${B(boa.formula)} é ${art(f)} ${nomeF(f)}, e a ponta "${FUNCOES[f].nome}" pede a fórmula de ${art(f)} ${nomeF(f)}.` },
        mas.map(p => ({ t: nomeP(p), porque: `Não: ${B(p.formula)} é ${art(M.funcaoDe(p.formula))} ${nomeF(M.funcaoDe(p.formula))}. A ponta precisa da fórmula de ${art(f)} ${nomeF(f)}.` }))));
      const ponta = emb(daFuncao(f))[0], boa2 = emb(PECAS.filter(p => p.rotulo === f && p.formula !== ponta))[0], mas2 = emb(PECAS.filter(p => p.rotulo !== f)).slice(0, 3);
      out.push(q({ id: id("sq"), tema: "sequencias", nivel: 3, tipo: "multipla", fonte: "Gerada a partir das peças", enunciado: `A ponta da mesa mostra a fórmula <b>${B(ponta)}</b>. Qual peça encaixa nela?` },
        { t: nomeP(boa2), porque: `Certo: ${B(ponta)} é ${art(f)} ${nomeF(f)}, então encaixa o lado "${FUNCOES[f].nome}" de uma peça.` },
        mas2.map(p => ({ t: nomeP(p), porque: `Não: o lado "${FUNCOES[p.rotulo].nome}" desta peça só encaixa numa fórmula de ${art(p.rotulo)} ${nomeF(p.rotulo)}; ${B(ponta)} é ${art(f)} ${nomeF(f)}.` }))));
    }
  }
  // 2: associação de colunas (uma fórmula de cada função)
  for (let i = 0; i < 8; i++) out.push({ id: id("as"), tema: "funcoes", nivel: 2, tipo: "associacao", fonte: "Gerada a partir das peças",
    enunciado: "Associe cada fórmula à sua função inorgânica.", pares: emb(ORDEM_FUNCOES.map(f => [emb(daFuncao(f))[0], f])) });
  // 4: montagem de fórmulas iônicas
  const pares = [["Al", "SO4"], ["Ca", "PO4"], ["Fe3", "O"], ["Mg", "Cl"], ["Na", "CO3"], ["NH4", "SO4"], ["Ba", "NO3"], ["Al", "OH"], ["K", "O"], ["Zn", "Cl"]];
  for (const [c, a] of pares) {
    const F = formulaIonica(c, a), C = CATIONS[c], A = ANIONS[a], ion = (f, carga) => `${bonitaIon(f)}<sup>${cargaTxt(carga)}</sup>`;
    const mk = (nC, nA) => (nC === 1 ? C.f || c : C.poli ? `(${c})${nC}` : `${C.f || c}${nC}`) + (nA === 1 ? a : A.poli ? `(${a})${nA}` : `${a}${nA}`);
    const sem = [mk(F.nA, F.nC), mk(1, 1), mk(F.nC * 2, F.nA * 2), mk(F.nC + 1, F.nA)].filter((v, i, x) => v !== F.formula && x.indexOf(v) === i).slice(0, 3);
    out.push(q({ id: id("io"), tema: "reacoes", nivel: 4, tipo: "multipla", fonte: "Gerada (montagem de fórmulas)", enunciado: `Qual é a fórmula do composto formado por ${ion(C.f || c, C.q)} e ${ion(a, -A.q)}?` },
      { t: B(F.formula), porque: `Certo: ${F.nC} × (${cargaTxt(C.q)}) + ${F.nA} × (${cargaTxt(-A.q)}) = 0. É o ${F.nome}.` },
      sem.map(v => ({ t: B(v), porque: `Não: as cargas precisam se anular. ${F.nC} cátion(s) de carga ${cargaTxt(C.q)} e ${F.nA} ânion(s) de carga ${cargaTxt(-A.q)}: ${B(F.formula)}.` }))));
  }
  // 5: neutralização
  for (const a of ACIDOS_NEUTRALIZACAO) for (const b of Object.keys(BASES_NEUTRALIZACAO)) {
    if (R() > 0.35) continue;
    const N = neutralizar(a, b), outros = emb(Object.keys(BASES_NEUTRALIZACAO).filter(x => x !== b)).slice(0, 3).map(x => neutralizar(a, x));
    out.push(q({ id: id("ne"), tema: "reacoes", nivel: 5, tipo: "multipla", fonte: "Gerada (neutralização)", enunciado: `Na neutralização total de <b>${B(a)}</b> com <b>${B(b)}</b>, qual sal se forma?` },
      { t: `${B(N.sal)} (${N.nomeSal})`, porque: `Certo: ${bonitaEq(N.equacao)}. O cátion da base com o ânion do ácido formam o sal; H⁺ + OH⁻ formam a água.` },
      outros.map(o => ({ t: `${B(o.sal)} (${o.nomeSal})`, porque: `Não: esse sal viria de ${B(o.base)}. Com ${B(b)}: ${bonitaEq(N.equacao)}.` }))));
  }
  return out.concat(AUTORAIS.map((x, i) => {
    const base = { fonte: "Questão autoral (GEPTEC)", ...x, id: "au" + (i + 1) };
    if (x.tipo !== "multipla") return base;
    const certa = x.alternativas[x.correta];
    return q(base, { t: certa.t, porque: certa.porque }, x.alternativas.filter((_, k) => k !== x.correta));
  }));
}

/* ---------- questões autorais (situações do cotidiano, verdadeiro ou falso e problemas) ---------- */
const VF = (tema, nivel, enunciado, verdade, porque) => ({ tema, nivel, tipo: "vf", enunciado,
  alternativas: [{ t: "Verdadeiro", porque: verdade ? `Certo. ${porque}` : `Não é verdade. ${porque}` }, { t: "Falso", porque: verdade ? `Na verdade, é verdadeiro. ${porque}` : `Certo, é falso. ${porque}` }], correta: verdade ? 0 : 1 });
const MC = (tema, nivel, enunciado, alts, correta) => ({ tema, nivel, tipo: "multipla", enunciado, alternativas: alts.map(([t, porque]) => ({ t, porque })), correta });
const AUTORAIS = [
  VF("funcoes", 1, "Todo composto que tem oxigênio é um óxido.", false, "H₂SO₄ e MgSO₄ têm oxigênio e não são óxidos: óxido é só o composto binário com o oxigênio."),
  VF("funcoes", 1, "NaOH e KOH liberam OH⁻ quando se dissolvem em água.", true, "São bases de Arrhenius: metal ligado ao grupo OH."),
  VF("funcoes", 1, "Os sais se formam na reação de um ácido com uma base.", true, "É a neutralização: ácido + base → sal + água."),
  VF("funcoes", 2, "A água (H₂O) é um ácido de Arrhenius porque começa com H.", false, "A água se ioniza muito pouco e é neutra; os ácidos de Arrhenius liberam H⁺ como único cátion em quantidade apreciável."),
  VF("funcoes", 2, "NH₄OH é uma base, mesmo sem ter metal na fórmula.", true, "O cátion amônio (NH₄⁺) faz o papel do metal: a solução libera OH⁻."),
  VF("sequencias", 1, "No dominó, a função escrita numa ponta é sempre a da fórmula da mesma peça.", false, "É o contrário que faz o jogo funcionar: a função da peça encaixa numa fórmula de outra peça."),
  VF("pontos", 3, "Pelo critério dos elementos distintos, H₂SO₄ vale 25 pontos.", true, "H 1 + S 16 + O 8 = 25. Com os índices, seria 2 + 16 + 32 = 50."),
  VF("propriedades", 4, "Na₂CO₃ é uma base, porque a sua solução tem pH acima de 7.", false, "É um sal (cátion Na⁺ e ânion carbonato) de caráter básico; ser básico em solução não muda a função."),
  VF("propriedades", 4, "Al(OH)₃ e Be(OH)₂ são anfóteros e, na abordagem de Arrhenius, continuam sendo bases.", true, "Reagem com ácidos e com bases fortes, mas liberam OH⁻ e têm o grupo OH: bases de Arrhenius."),
  VF("ph", 3, "Uma solução com pH 3 é mais ácida que uma com pH 5.", true, "Quanto menor o pH, mais ácida; cada unidade a menos é 10 vezes mais H⁺."),
  VF("ph", 3, "A fenolftaleína fica rosa em solução de vinagre.", false, "A fenolftaleína é incolor em meio ácido e fica rosa em meio básico (pH acima de cerca de 8,2)."),
  MC("propriedades", 4, "Um agricultor joga cal viva (CaO) num solo muito ácido. Por que isso corrige a acidez?", [
    ["Porque o CaO é um óxido básico: com a água forma Ca(OH)₂, que neutraliza os ácidos do solo.", "Certo: óxidos de metais alcalino-terrosos são básicos."],
    ["Porque o CaO é um óxido ácido e desloca os ácidos do solo.", "Não: óxidos de metal tendem a ser básicos; óxidos ácidos (como SO₃) acidificariam ainda mais."],
    ["Porque o CaO é um sal neutro que dilui o ácido.", "Não: CaO é óxido (binário com O), não sal."],
    ["Porque o CaO absorve o oxigênio do solo.", "Não: a correção vem da neutralização, não do oxigênio."]], 0),
  MC("reacoes", 4, "O trióxido de enxofre (SO₃) reage com a água. Qual é o produto?", [
    ["H₂SO₄", "Certo: SO₃ + H₂O → H₂SO₄. Por isso o SO₃ é um óxido ácido e participa da chuva ácida."],
    ["H₂SO₃", "Não: o H₂SO₃ (ácido sulfuroso) vem do SO₂."], ["S(OH)₃", "Não: óxido de ametal com água forma ácido, não base."], ["SO₂ + H₂O₂", "Não: não há decomposição; ocorre uma adição de água."]], 0),
  MC("reacoes", 4, "O Na₂O reage com a água. O que se forma?", [
    ["2 NaOH", "Certo: Na₂O + H₂O → 2 NaOH. É um óxido básico."], ["NaCl + H₂", "Não: não há cloro nos reagentes."],
    ["Na₂CO₃", "Não: não há carbono nos reagentes."], ["H₂O₂ + Na", "Não: o sódio não é liberado como metal."]], 0),
  MC("propriedades", 4, "O ZnO reage tanto com HCl quanto com NaOH. Como se classifica esse óxido?", [
    ["Anfótero", "Certo: reage com ácidos e com bases fortes."], ["Ácido", "Não: um óxido ácido não reage com HCl."],
    ["Básico", "Não: um óxido básico não reage com NaOH."], ["Neutro", "Não: óxidos neutros (como CO e NO) não reagem com nenhum dos dois."]], 0),
  MC("reacoes", 4, "Um antiácido com Al(OH)₃ neutraliza o HCl do estômago. Qual equação representa a reação?", [
    ["3 HCl + Al(OH)₃ → AlCl₃ + 3 H₂O", "Certo: três H⁺ para três OH⁻; o sal é o cloreto de alumínio."],
    ["HCl + Al(OH)₃ → AlCl + H₂O", "Não: Al³⁺ precisa de três Cl⁻."], ["HCl + Al(OH)₃ → AlOH + HClO", "Não: na neutralização, H⁺ e OH⁻ formam água."],
    ["3 HCl + Al(OH)₃ → Al + 3 HClO", "Não: o alumínio não sai como metal."]], 0),
  MC("propriedades", 4, "Qual destes óxidos, lançado pelas chaminés, é um dos principais causadores da chuva ácida?", [
    ["SO₃", "Certo: com a água forma H₂SO₄. Os óxidos de nitrogênio também causam chuva ácida."],
    ["CaO", "Não: é um óxido básico e serve para corrigir solos ácidos."], ["MgO", "Não: óxido básico."], ["ZnO", "Não: anfótero e pouco solúvel."]], 0),
  MC("propriedades", 4, "Qual destes ácidos é fraco?", [
    ["HF", "Certo: em água, o HF se ioniza pouco. Mesmo fraco, é muito perigoso."], ["HCl", "Não: é forte."], ["HI", "Não: é forte."], ["HNO₃", "Não: é forte."]], 0),
  MC("propriedades", 4, "Por que o ácido fluorídrico (HF) não pode ser guardado em frascos de vidro?", [
    ["Porque reage com o SiO₂ do vidro.", "Certo: é por isso que o HF grava vidro."], ["Porque é um gás que escapa pelo vidro.", "Não: o vidro não é poroso ao HF; o problema é a reação."],
    ["Porque é uma base forte.", "Não: HF é ácido."], ["Porque a luz o decompõe.", "Não: quem amarela com a luz é o HNO₃."]], 0),
  MC("propriedades", 4, "O gelo-seco é o CO₂ sólido. Como se classifica o CO₂?", [
    ["Óxido ácido: com a água forma H₂CO₃.", "Certo: por isso a chuva sem poluição já tem pH perto de 5,6."], ["Óxido básico.", "Não: o carbono é ametal."],
    ["Ácido de Arrhenius.", "Não: não tem hidrogênio."], ["Sal.", "Não: é binário com oxigênio."]], 0),
  MC("propriedades", 4, "Por que uma solução de NaCl acende uma lâmpada num circuito, e a de açúcar não?", [
    ["Porque o NaCl se dissocia em íons livres, que conduzem a corrente.", "Certo: compostos iônicos dissolvidos conduzem eletricidade."],
    ["Porque o NaCl é um ácido forte.", "Não: é um sal."], ["Porque o açúcar é um óxido.", "Não: o açúcar é molecular e não libera íons."], ["Porque o sódio é um metal sólido na solução.", "Não: o sódio está como íon Na⁺."]], 0),
  MC("ph", 3, "O leite de magnésia, Mg(OH)₂, tem pH perto de 10,5. Essa suspensão é:", [
    ["básica", "Certo: pH acima de 7 e o Mg(OH)₂ é base."], ["ácida", "Não: ácidas têm pH abaixo de 7."], ["neutra", "Não: neutro é pH 7 a 25 °C."], ["salina, sem caráter", "Não: o pH indica caráter básico."]], 0),
  MC("ph", 4, "Gotas de azul de bromotimol numa solução deixam-na amarela. O meio é:", [
    ["ácido (pH abaixo de cerca de 6)", "Certo: o azul de bromotimol fica amarelo em meio ácido, verde perto do neutro e azul no básico."],
    ["básico", "Não: no básico ele fica azul."], ["neutro", "Não: no neutro ele fica verde."], ["impossível dizer", "Não: a cor amarela já indica meio ácido."]], 0),
  MC("nox", 5, "Qual é o NOX do nitrogênio na amônia aquosa, NH₄OH?", [
    ["−3", "Certo: N + 5(+1) + (−2) = 0 → N = −3."], ["+3", "Não: confira o sinal: a soma tem de ser zero."], ["+5", "Não: +5 é o NOX do N no HNO₃."], ["0", "Não: zero é o NOX das substâncias simples."]], 0),
  MC("nox", 5, "O ferro aparece em FeO e em FeI₃. Quais são os seus NOX nesses compostos?", [
    ["+2 no FeO e +3 no FeI₃", "Certo: Fe + (−2) = 0; Fe + 3(−1) = 0."], ["+3 nos dois", "Não: no FeO é +2."], ["+2 nos dois", "Não: no FeI₃ é +3."], ["−2 e −3", "Não: o metal tem NOX positivo."]], 0),
  MC("reacoes", 5, "Na equação x H₃PO₄ + y Ca(OH)₂ → Ca₃(PO₄)₂ + z H₂O, quais são os menores coeficientes inteiros x, y e z?", [
    ["2, 3 e 6", "Certo: 2 PO₄³⁻ para 3 Ca²⁺, e 6 H⁺ com 6 OH⁻ formam 6 H₂O."], ["1, 1 e 2", "Não: o sal tem 3 Ca e 2 PO₄."], ["3, 2 e 6", "Não: troque: são 2 ácidos e 3 bases."], ["2, 3 e 3", "Não: 6 H⁺ formam 6 H₂O."]], 0),
  MC("reacoes", 5, "Quantos gramas de NaOH neutralizam totalmente 98 g de H₂SO₄? (H = 1, O = 16, Na = 23, S = 32)", [
    ["80 g", "Certo: H₂SO₄ + 2 NaOH → Na₂SO₄ + 2 H₂O; 98 g é 1 mol de ácido, que pede 2 mol de NaOH (2 × 40 g)."], ["40 g", "Não: o H₂SO₄ tem dois H⁺, que pedem 2 mol de NaOH."],
    ["98 g", "Não: a proporção é em mol, não em massa."], ["120 g", "Não: seriam 3 mol de NaOH."]], 0),
  MC("reacoes", 5, "Ao juntar Ba(OH)₂ e H₂SO₄, forma-se um sólido branco. Que sólido é esse?", [
    ["BaSO₄, sulfato de bário, insolúvel", "Certo: Ba(OH)₂ + H₂SO₄ → BaSO₄↓ + 2 H₂O."], ["BaO", "Não: o óxido não se forma nessa reação."],
    ["Ba(HSO₄)₂ dissolvido", "Não: com quantidades iguais em mol a neutralização é total."], ["S sólido", "Não: o enxofre continua no ânion sulfato."]], 0),
  MC("reacoes", 5, "O calcário (CaCO₃) borbulha quando recebe gotas de HCl. Qual gás sai?", [
    ["CO₂", "Certo: CaCO₃ + 2 HCl → CaCl₂ + H₂O + CO₂."], ["H₂", "Não: o H₂ sai de metais com ácido."], ["Cl₂", "Não: o cloro continua como cloreto."], ["O₂", "Não: o oxigênio fica na água e no CO₂."]], 0),
  MC("elementos", 3, "Qual é a massa molar do CaCO₃? (C = 12, O = 16, Ca = 40)", [
    ["100 g/mol", "Certo: 40 + 12 + 3 × 16 = 100."], ["68 g/mol", "Não: são três oxigênios: 3 × 16."], ["84 g/mol", "Não: 84 é a massa do MgCO₃."], ["116 g/mol", "Não: confira a conta: 40 + 12 + 48."]], 0)
];
