/* Dominó Inorgânico · testes automáticos (rode antes de publicar):
     node dominoinorganico/testes/testar.mjs
   Confere as 28 peças, as classificações, os encaixes válidos e proibidos, partidas simuladas,
   fechamentos, empates, os dois critérios de pontos e os carimbos ?v= das páginas. */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, "..");
const ler = (arq) => readFileSync(join(RAIZ, arq), "utf8");
const V = (ler("js/app.js").match(/motor\.js\?v=(\w+)/) || [])[1];
const D = await import(`../js/dados.js?v=${V}`);
const html0 = ler("index.html");
const M = await import(`../js/motor.js?v=${V}`);

let n = 0, falhas = [];
const ok = (cond, nome) => { n++; if (!cond) falhas.push(nome); };
const igual = (a, b, nome) => ok(JSON.stringify(a) === JSON.stringify(b), `${nome}: esperado ${JSON.stringify(b)}, veio ${JSON.stringify(a)}`);

/* ---------- 1. as 28 peças (tabela da spec / apêndices A, B e C) ---------- */
const TABELA = [[1, "acido", "KOH"], [2, "base", "FeI3"], [3, "sal", "FeO"], [4, "oxido", "HF"], [5, "acido", "NaCl"], [6, "base", "MgO"], [7, "sal", "HCl"],
  [8, "oxido", "NaOH"], [9, "acido", "CaO"], [10, "base", "HI"], [11, "sal", "Ba(OH)2"], [12, "oxido", "KCl"], [13, "acido", "HCN"], [14, "base", "Be(OH)2"],
  [15, "sal", "CaCO3"], [16, "oxido", "SO3"], [17, "acido", "Al(OH)3"], [18, "base", "Na2CO3"], [19, "sal", "ZnO"], [20, "oxido", "H2SO4"], [21, "acido", "NaNO3"],
  [22, "base", "Na2O"], [23, "sal", "H3PO4"], [24, "oxido", "NH4OH"], [25, "acido", "CO2"], [26, "base", "HNO3"], [27, "sal", "Pb(OH)4"], [28, "oxido", "MgSO4"]];
igual(D.PECAS.length, 28, "28 peças");
for (const [id, rotulo, formula] of TABELA) {
  const p = D.PECAS.find(x => x.id === id);
  ok(p && p.rotulo === rotulo && p.formula === formula, `peça ${id} = ${rotulo} | ${formula}`);
}
igual(new Set(D.PECAS.map(p => p.formula)).size, 28, "cada fórmula aparece numa peça só");

/* ---------- 2. classificação (Arrhenius, Ensino Médio) ---------- */
const CLASSE = { acido: ["HF", "HCl", "HI", "HCN", "H2SO4", "H3PO4", "HNO3"], base: ["KOH", "NaOH", "Ba(OH)2", "Be(OH)2", "Al(OH)3", "NH4OH", "Pb(OH)4"],
  sal: ["FeI3", "NaCl", "KCl", "CaCO3", "Na2CO3", "NaNO3", "MgSO4"], oxido: ["FeO", "MgO", "CaO", "SO3", "ZnO", "Na2O", "CO2"] };
for (const [f, lista] of Object.entries(CLASSE)) for (const fo of lista) igual(D.COMPOSTOS[fo] && D.COMPOSTOS[fo].funcao, f, `${fo} é ${f}`);
igual(Object.keys(D.COMPOSTOS).length, 28, "28 compostos na biblioteca");
for (const f of D.ORDEM_FUNCOES) {
  igual(D.PECAS.filter(p => p.rotulo === f).length, 7, `7 rótulos "${f}"`);
  igual(D.PECAS.filter(p => M.funcaoDe(p.formula) === f).length, 7, `7 fórmulas de ${f}`);
  ok(D.FUNCOES[f].simbolo && D.FUNCOES[f].padrao && D.FUNCOES[f].nome, `${f} tem nome, símbolo e padrão (não só cor)`);
}
for (const [fo, c] of Object.entries(D.COMPOSTOS)) ok(c.nome && c.porque && c.cotidiano, `${fo} tem nome, porquê e cotidiano`);
ok(D.AUDITORIA.some(a => /Na₂CO₃|Na2CO3/.test(JSON.stringify(a)) && /18/.test(JSON.stringify(a))), "auditoria registra a peça 18 (NaCO₃ → Na₂CO₃)");

/* ---------- 3. elementos, fórmulas e pontos ---------- */
const Z = { H: 1, Be: 4, C: 6, N: 7, O: 8, F: 9, Na: 11, Mg: 12, Al: 13, P: 15, S: 16, Cl: 17, K: 19, Ca: 20, Fe: 26, Zn: 30, I: 53, Ba: 56, Pb: 82 };
for (const [el, z] of Object.entries(Z)) igual(D.ELEMENTOS[el] && D.ELEMENTOS[el].z, z, `Z do ${el}`);
for (const fo of Object.keys(D.COMPOSTOS)) ok(Object.keys(M.atomos(fo)).every(el => D.ELEMENTOS[el]), `elementos de ${fo} cadastrados`);
igual(M.atomos("Ba(OH)2"), { Ba: 1, O: 2, H: 2 }, "átomos de Ba(OH)₂");
igual(M.atomos("NH4OH"), { N: 1, H: 5, O: 1 }, "átomos de NH₄OH");
igual(M.atomos("Pb(OH)4"), { Pb: 1, O: 4, H: 4 }, "átomos de Pb(OH)₄");
igual(M.pontosFormula("Ba(OH)2", "distintos"), 65, "Ba(OH)₂ distintos = 56+8+1");
igual(M.pontosFormula("Ba(OH)2", "atomos"), 74, "Ba(OH)₂ átomos = 56+16+2");
igual(M.pontosFormula("H2SO4", "distintos"), 25, "H₂SO₄ distintos");
igual(M.pontosFormula("H2SO4", "atomos"), 50, "H₂SO₄ átomos");
igual(M.pontosFormula("H3PO4", "distintos"), 24, "H₃PO₄ distintos");
igual(M.pontosFormula("Al(OH)3", "distintos"), 22, "Al(OH)₃ distintos");
igual(M.bonita("Na2CO3"), "Na₂CO₃", "índices em subscrito");
ok(Math.abs(M.massaMolar("H2SO4") - 98.07) < 0.05, "massa molar do H₂SO₄ ≈ 98,07");

/* ---------- 4. encaixes ---------- */
const rodadaCom = (maos, vez = 0, cfg = {}) => ({ cfg: { ...M.CONFIG_PADRAO, jogadores: maos.length, ...cfg }, maos, dorme: [], mesa: [], vez, inicio: vez, passes: 0, jogadas: [], fim: null });
{ // Figura 02 do capítulo: [CO₂|Ácido]—[HNO₃|Base]—[Pb(OH)₄|Sal]
  const r = rodadaCom([[25, 26, 27, 1], [2, 3, 4, 5]]);
  ok(M.jogar(r, 0, 25, "dir").ok, "abre com CO₂ | Ácido");
  r.vez = 0; ok(M.jogar(r, 0, 26, "dir").ok, "Ácido recebe HNO₃");
  r.vez = 0; ok(M.jogar(r, 0, 27, "dir").ok, "Base recebe Pb(OH)₄");
  igual(r.mesa.map(m => m.lados.map(l => l.valor)), [["CO2", "acido"], ["HNO3", "base"], ["Pb(OH)4", "sal"]], "a corrente da Figura 02");
  igual([M.pontaEsq(r).tipo, M.pontaDir(r).tipo], ["formula", "funcao"], "pontas: fórmula à esquerda, função à direita");
  r.vez = 0; const antes = JSON.stringify(r), e = M.jogar(r, 0, 1, "dir");
  ok(!e.ok && /KOH/.test(e.explicacao) && /base/.test(e.explicacao), "Sal recusa KOH e explica que é base");
  igual(JSON.stringify(r), antes, "encaixe recusado não muda nada");
  const e2 = M.jogar(r, 0, 1, "esq");
  ok(!e2.ok && /CO₂/.test(e2.explicacao) && /óxido/.test(e2.explicacao), "ponta CO₂ recusa o lado Ácido e explica que CO₂ é óxido");
  igual(M.jogar(r, 1, 4, "esq").ok, false, "fora da vez não joga");
}
{ // ponta de fórmula recebe a peça cujo rótulo é a função dela
  const r = rodadaCom([[25, 4, 16], [2]]);
  M.jogar(r, 0, 25, "dir"); r.vez = 0;
  ok(M.jogar(r, 0, 4, "esq").ok, "CO₂ (óxido) recebe o lado Óxido da peça 4");
  igual(r.mesa[0].lados.map(l => l.valor), ["HF", "oxido"], "a peça 4 entra virada: HF fica na nova ponta");
}
// todas as combinações peça × ponta
for (const p of D.PECAS) for (const f of D.ORDEM_FUNCOES) {
  igual(!!M.ladoQueEncaixa(p, { tipo: "funcao", valor: f }), M.funcaoDe(p.formula) === f, `peça ${p.id} na ponta ${f}`);
}
for (const p of D.PECAS) for (const q of D.PECAS) {
  igual(!!M.ladoQueEncaixa(p, { tipo: "formula", valor: q.formula }), p.rotulo === M.funcaoDe(q.formula), `peça ${p.id} na ponta ${q.formula}`);
}

/* ---------- 5. passe, batida, fechamentos e empates ---------- */
{
  const r = rodadaCom([[25, 26], [1, 2]]);   // depois de CO₂|Ácido, o jogador 1 tem KOH e FeI₃: nada encaixa
  M.jogar(r, 0, 25, "dir");
  ok(M.passar(r, 1).ok, "passa quando nada encaixa");
  ok(M.jogar(r, 0, 26, "dir").ok && r.fim && r.fim.como === "bateu" && r.fim.quem === 0, "bate com a última peça");
  igual(M.resultado(r).vencedor, 0, "quem bate vence");
  igual(M.resultado(r).levou, M.pontosMao([1, 2], "distintos"), "quem bate leva os pontos da mão dos outros");
}
// resultados montados à mão: empates e fechamento forçado
const parIgual = (() => { for (const a of D.PECAS) for (const b of D.PECAS) if (a.id < b.id && M.pontosMao([a.id]) === M.pontosMao([b.id])) return [a.id, b.id]; })();
ok(parIgual, "há duas peças com os mesmos pontos (para testar empate)");
const fim = (maos, f, cfg = {}) => M.resultado({ ...rodadaCom(maos, 0, cfg), fim: f });
igual(fim([[parIgual[0]], [parIgual[1]]], { como: "fechou", quem: 0, forcado: false }).vencedor, null, "empate no natural: ninguém vence (padrão)");
igual(fim([[parIgual[0]], [parIgual[1], 2]], { como: "fechou", quem: 0, forcado: false }, { empate: "menos_pecas" }).vencedor !== undefined, true, "opção menos peças roda");
{
  const leve = D.PECAS.reduce((a, b) => (M.pontosMao([b.id]) < M.pontosMao([a.id]) ? b : a)).id;
  const pesada = D.PECAS.reduce((a, b) => (M.pontosMao([b.id]) > M.pontosMao([a.id]) ? b : a)).id;
  igual(fim([[leve], [pesada]], { como: "fechou", quem: 0, forcado: true }).vencedor, 0, "forçado: quem fechou com menos pontos vence");
  igual(fim([[pesada], [leve]], { como: "fechou", quem: 0, forcado: true }).vencedor, 1, "forçado: quem fechou com mais pontos perde");
  igual(fim([[parIgual[0]], [parIgual[1]]], { como: "fechou", quem: 0, forcado: true }).vencedor, 1, "forçado: empatar também perde");
  igual(fim([[leve], [pesada]], { como: "fechou", quem: 0, forcado: false }, { criterio: "atomos" }).pontos, [M.pontosMao([leve], "atomos"), M.pontosMao([pesada], "atomos")], "critério átomos no fim da rodada");
}

/* ---------- 6. pedra, papel e tesoura ---------- */
igual(M.pptRodada({ 0: "pedra", 1: "tesoura" }), [0], "pedra vence tesoura");
igual(M.pptRodada({ 0: "papel", 1: "tesoura", 2: "papel" }), [1], "tesoura vence papel");
igual(M.pptRodada({ 0: "pedra", 1: "papel", 2: "tesoura" }), [0, 1, 2], "os três: empate, todos seguem");

/* ---------- 7. partidas simuladas com o computador ---------- */
let rodadas = 0, invalidas = 0, quebras = 0, partidas = 0;
const tipos = { bateu: 0, natural: 0, forcado: 0 };
for (let s = 1; s <= 300; s++) {
  const rng = M.rngSemente(s), jog = 2 + (s % 3), nivel = ["facil", "medio", "dificil"][s % 3];
  const cfg = { jogadores: jog, meta: 3, criterio: s % 2 ? "distintos" : "atomos", empate: s % 4 ? "ninguem" : "menos_pecas" };
  const p = M.novaPartida(cfg);
  let guarda = 0;
  while (p.vencedor === null && guarda++ < 40) {
    const r = M.novaRodada(cfg, rng, p.proximo);
    let passos = 0;
    while (!r.fim && passos++ < 200) {
      const m = M.escolherJogada(r, r.vez, nivel, rng);
      if (m) {
        const antes = M.clonar(r), quem = r.vez;
        if (!M.jogar(r, quem, m.id, m.lado).ok) invalidas++;
        else if (r.fim && r.fim.como === "fechou") { // confere à parte se o fechamento foi forçado: havia outra jogada que deixava o jogo aberto?
          const abre = M.jogadasValidas(antes, quem).filter(o => !(o.id === m.id && o.lado === m.lado)).some(o => {
            const t = M.clonar(antes); M.jogar(t, quem, o.id, o.lado); return !t.fim || t.fim.como === "bateu";
          });
          if (abre !== r.fim.forcado) quebras++;
          if (M.resultado(r).pontos.some((v, j) => v !== M.pontosMao(r.maos[j], cfg.criterio))) quebras++;
          if (!r.fim.forcado) { const res = M.resultado(r), min = Math.min(...res.pontos); if (res.vencedor !== null && res.pontos[res.vencedor] !== min) quebras++; }
        }
      }
      else if (!M.passar(r, r.vez).ok) invalidas++;
      if (!r.fim && r.passes >= jog) { quebras++; break; }  // todos passaram sem a rodada fechar: não pode acontecer
    }
    for (let k = 1; k < r.mesa.length; k++) {
      const a = r.mesa[k - 1].lados[1], b = r.mesa[k].lados[0];
      const certo = a.tipo !== b.tipo && (a.tipo === "funcao" ? M.funcaoDe(b.valor) === a.valor : M.funcaoDe(a.valor) === b.valor);
      if (!certo) quebras++;
    }
    const total = r.mesa.length + r.maos.reduce((t, x) => t + x.length, 0) + r.dorme.length;
    if (total !== 28) quebras++;
    if (r.fim) { tipos[r.fim.como === "bateu" ? "bateu" : r.fim.forcado ? "forcado" : "natural"]++; M.registrarRodada(p, r); rodadas++; }
  }
  if (p.vencedor !== null) { partidas++; ok(p.placar[p.vencedor] === 3, `partida ${s}: campeão chega à meta`); }
}
igual(invalidas, 0, "o computador nunca tenta jogada inválida");
igual(quebras, 0, "cadeias válidas, 28 peças sempre contadas e rodadas sempre terminam");
ok(partidas >= 290, `partidas simuladas terminam (${partidas}/300)`);
ok(tipos.bateu && tipos.natural && tipos.forcado, `aparecem os três finais (${JSON.stringify(tipos)})`);
{ // depois de uma rodada sem vencedor, começa o próximo jogador
  const p = M.novaPartida({ jogadores: 3 }), r = { ...rodadaCom([[parIgual[0]], [parIgual[1]], [D.PECAS.find(x => M.pontosMao([x.id]) > M.pontosMao([parIgual[0]])).id]], 1), fim: { como: "fechou", quem: 1, forcado: false } };
  r.inicio = 1; const res = M.registrarRodada(p, r);
  igual([res.vencedor, p.proximo], [null, 2], "rodada empatada: sai o próximo");
}

/* ---------- 8. questões do capítulo ---------- */
igual(D.QUESTOES_CAPITULO.length, 5, "5 questões do capítulo");
igual(D.QUESTOES_CAPITULO.map(q => q.correta), [2, 3, 2, 2, 0], "gabarito do capítulo (C, D, C, C, A)");
for (const q of D.QUESTOES_CAPITULO) ok(q.fonte && q.alternativas.length === 5 && q.comentario, `questão ${q.fonte} completa`);

/* ---------- 10. versão 2.0: tabela periódica ---------- */
const TP = await import(`../js/tabela.js?v=${V}`), Q = await import(`../js/quimica.js?v=${V}`), QZ = await import(`../js/quiz.js?v=${V}`);
igual(TP.TABELA.length, 118, "tabela com 118 elementos");
igual(TP.TABELA.map(e => e.z), Array.from({ length: 118 }, (_, i) => i + 1), "Z de 1 a 118, em ordem e sem repetir");
igual(new Set(TP.TABELA.map(e => e.simbolo)).size, 118, "118 símbolos diferentes");
{ const casas = new Set(); let ruins = 0;
  for (const e of TP.TABELA) { const c = TP.posicao(e); if (!(c.linha >= 1 && c.linha <= 10 && c.coluna >= 1 && c.coluna <= 18)) ruins++; casas.add(c.linha + ":" + c.coluna);
    if (!(TP.massaNum(e) > 0) || !TP.CATEGORIAS[e.categoria] || !TP.ESTADOS[e.estado]) ruins++; }
  igual(ruins, 0, "posição, massa, categoria e estado válidos em todos"); igual(casas.size, 118, "cada elemento numa casa própria da tabela"); }
for (const [s, el] of Object.entries(D.ELEMENTOS)) { const t = TP.POR_SIMBOLO[s];
  ok(t && t.z === el.z && Math.abs(TP.massaNum(t) - el.massa) < 0.01, `${s}: Z e massa da tabela iguais aos das peças`); }
igual([TP.POR_SIMBOLO.Br.estado, TP.POR_SIMBOLO.Hg.estado, TP.POR_SIMBOLO.Ne.estado, TP.POR_SIMBOLO.Fe.estado], ["l", "l", "g", "s"], "estados a 25 °C (Br, Hg, Ne, Fe)");

/* ---------- 11. versão 2.0: química (íons, neutralização, NOX, pH) ---------- */
igual(Q.formulaIonica("Al", "SO4").formula, "Al2(SO4)3", "Al³⁺ + SO₄²⁻ → Al2(SO4)3");
igual(Q.formulaIonica("Fe3", "O").formula, "Fe2O3", "Fe³⁺ + O²⁻ → Fe2O3");
igual(Q.formulaIonica("NH4", "SO4").formula, "(NH4)2SO4", "NH₄⁺ + SO₄²⁻ → (NH4)2SO4");
igual(Q.formulaIonica("Ca", "PO4").formula, "Ca3(PO4)2", "Ca²⁺ + PO₄³⁻ → Ca3(PO4)2");
igual([Q.formulaIonica("Na", "OH").funcao, Q.formulaIonica("Na", "O").funcao, Q.formulaIonica("Na", "Cl").funcao], ["base", "oxido", "sal"], "função da fórmula montada");
{ let ruins = 0;
  for (const c of Object.keys(Q.CATIONS)) for (const a of Object.keys(Q.ANIONS)) { const f = Q.formulaIonica(c, a);
    if (!Q.conferirMontagem(c, a, f.nC, f.nA).ok || Q.conferirMontagem(c, a, f.nC * 2, f.nA * 2).ok || Q.conferirMontagem(c, a, f.nC + 1, f.nA).ok) ruins++; }
  igual(ruins, 0, "montagem: aceita a menor proporção e recusa cargas que não se anulam ou índices dobrados"); }
{ const r = Q.neutralizar("H3PO4", "Ca(OH)2"); igual([r.cA, r.cB, r.sal, r.cAgua], [2, 3, "Ca3(PO4)2", 6], "2 H3PO4 + 3 Ca(OH)2 → Ca3(PO4)2 + 6 H2O"); }
{ let ruins = 0; const at = f => M.atomos(f);
  for (const a of Q.ACIDOS_NEUTRALIZACAO) for (const b of Object.keys(Q.BASES_NEUTRALIZACAO)) { const r = Q.neutralizar(a, b), soma = {};
    const add = (f, c, s) => { for (const [e, n] of Object.entries(at(f))) soma[e] = (soma[e] || 0) + s * c * n; };
    add(a, r.cA, 1); add(b, r.cB, 1); add(r.sal, 1, -1); add("H2O", r.cAgua, -1);
    if (Object.values(soma).some(v => v !== 0)) ruins++; }
  igual(ruins, 0, "as 49 neutralizações ficam balanceadas (átomos dos dois lados)"); }
igual(Q.bonitaEq("2 H3PO4 + 3 Ca(OH)2 → Ca3(PO4)2 + 6 H2O"), "2 H₃PO₄ + 3 Ca(OH)₂ → Ca₃(PO₄)₂ + 6 H₂O", "coeficientes fora do subscrito");
for (const [f, el, v] of [["H2SO4", "S", 6], ["HNO3", "N", 5], ["NH4OH", "N", -3], ["FeI3", "Fe", 3], ["Pb(OH)4", "Pb", 4], ["H3PO4", "P", 5], ["CaCO3", "C", 4], ["SO3", "S", 6], ["FeO", "Fe", 2], ["HCN", "C", 2], ["NaNO3", "N", 5], ["MgSO4", "S", 6]])
  igual((Q.nox(f) || {})[el], v, `NOX do ${el} em ${f}`);
for (const f of Object.keys(D.COMPOSTOS)) { const r = Q.nox(f); if (!r) continue; const at = M.atomos(f);
  igual(Object.entries(r).reduce((t, [e, v]) => t + v * at[e], 0), 0, `soma dos NOX de ${f} é zero`); }
ok(Q.PH.every(s => s.ph >= 0 && s.ph <= 14) && Q.INDICADORES.every(i => [0, 3, 7, 10, 14].every(ph => Q.corIndicador(i, ph))), "pH entre 0 e 14 e cada indicador tem cor em toda a escala");
igual([Q.carater(3), Q.carater(7), Q.carater(12)], ["ácido", "neutro", "básico"], "caráter pelo pH");

/* ---------- 12. versão 2.0: banco do quiz ---------- */
const BANCO = QZ.gerarBanco();
ok(BANCO.length >= 250, `banco com ao menos 250 questões (${BANCO.length})`);
igual(new Set(BANCO.map(x => x.id)).size, BANCO.length, "ids de questão sem repetir");
{ const ruins = BANCO.filter(x => !x.enunciado || !QZ.TEMAS[x.tema] || !QZ.NIVEIS[x.nivel] || !x.fonte ||
    (x.tipo === "associacao" ? !(x.pares && x.pares.length >= 3) : !(x.alternativas && x.alternativas.length >= 2 && x.correta >= 0 && x.correta < x.alternativas.length
      && new Set(x.alternativas.map(a => a.t)).size === x.alternativas.length && x.alternativas.every(a => a.porque))));
  igual(ruins.map(x => x.id), [], "toda questão tem tema, nível, fonte, gabarito válido, alternativas diferentes e justificativa em cada uma"); }
for (const nv of [1, 2, 3, 4, 5]) ok(BANCO.some(x => x.nivel === nv), `nível ${nv} tem questões`);
for (const t of Object.keys(QZ.TEMAS)) ok(BANCO.some(x => x.tema === t), `tema ${t} tem questões`);
ok(!BANCO.some(x => /enem|vestibular/i.test(x.fonte)), "nenhuma questão autoral se diz ENEM ou vestibular");
ok(BANCO.filter(x => /autoral/i.test(x.fonte)).length >= 30, "30 questões autorais (GEPTEC)");
for (const x of BANCO.filter(x => x.formula && x.tema === "funcoes")) ok(x.alternativas[x.correta].t === D.FUNCOES[D.COMPOSTOS[x.formula].funcao].nome, `gabarito da função de ${x.formula}`);
igual(JSON.stringify(QZ.gerarBanco()) === JSON.stringify(BANCO), true, "o banco sai igual a cada carga (sorteio com semente)");
igual(D.BIBLIO && Object.keys(D.COMPOSTOS).every(f => D.BIBLIO[f] && D.BIBLIO[f].prop && D.BIBLIO[f].industria && D.BIBLIO[f].ambiente), true, "biblioteca com ficha dos 28 compostos");

/* ---------- 13. versão 3.0: o motor do servidor (PHP) joga igual ao do navegador ---------- */
{
  const { gerarPhp } = await import("../ferramentas/gerar-php.mjs");
  igual(readFileSync(join(RAIZ, "..", "api", "_domino_dados.php"), "utf8") === gerarPhp(), true, "api/_domino_dados.php igual a js/dados.js (rode ferramentas/gerar-php.mjs)");
  const { spawnSync } = await import("node:child_process");
  const PHP = process.env.PHP || "php", tem = spawnSync(PHP, ["-v"]).status === 0;
  if (!tem) console.log("ℹ️ PHP não encontrado: a comparação dos motores JS × PHP foi pulada (defina PHP=caminho do php.exe).");
  else {
    const casos = [], esperado = [], canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
    for (let s = 1; s <= 600; s++) {
      const rng = M.rngSemente(7000 + s), jog = 2 + (s % 3);
      const cfg = { ...M.CONFIG_PADRAO, jogadores: jog, criterio: s % 2 ? "atomos" : "distintos", empate: s % 4 < 2 ? "menos_pecas" : "ninguem" };
      const ordem = M.embaralhar(D.PECAS.map(p => p.id), rng), inicio = s % jog;
      const r = M.novaRodada(cfg, () => 0, inicio); // ordem substituída logo abaixo pela sorteada
      r.maos = Array.from({ length: jog }, (_, j) => ordem.slice(j * 6, (j + 1) * 6)); r.dorme = ordem.slice(jog * 6);
      const p = M.novaPartida(cfg, inicio), lances = [], passos = [];
      for (let k = 0; k < 120 && !r.fim; k++) {
        const val = M.jogadasValidas(r), j = r.vez;
        let l;
        const erradas = r.mesa.length ? r.maos[j].flatMap(id => ["esq", "dir"].map(lado => ({ id, lado }))).filter(m => !val.some(v => v.id === m.id && v.lado === m.lado)) : [];
        if (rng() < 0.08) l = { tipo: "auto", j };
        else if (erradas.length && rng() < 0.25) l = { tipo: "jogar", j, ...erradas[Math.floor(rng() * erradas.length)] };
        else if (rng() < 0.03) l = { tipo: "jogar", j: (j + 1) % jog, id: r.maos[(j + 1) % jog][0], lado: "dir" }; // fora da vez
        else if (val.length) l = { tipo: "jogar", j, ...val[Math.floor(rng() * val.length)] };
        else l = { tipo: "passar", j };
        lances.push(l);
        let res;
        if (l.tipo === "jogar") { res = M.jogar(r, l.j, l.id, l.lado); if (res.ok === false && res.ponta === undefined) delete res.ponta; }
        else if (l.tipo === "passar") res = M.passar(r, l.j);
        else { const m = M.escolherJogada(r, l.j, "medio"); res = { auto: m }; }
        passos.push({ res, vez: r.vez, mesa: r.mesa.map(m => [m.id, m.lados[0].valor, m.lados[1].valor]), validas: r.fim ? [] : M.jogadasValidas(r), fim: r.fim });
      }
      casos.push({ cfg, ordem, inicio, lances });
      esperado.push({ passos, resultado: M.resultado(r), partida: r.fim ? (M.registrarRodada(p, r), p) : null });
    }
    const out = spawnSync(PHP, [join(AQUI, "motor_php.php")], { input: JSON.stringify(casos), maxBuffer: 1 << 28, encoding: "utf8" });
    let php = null; try { php = JSON.parse(out.stdout); } catch (e) { falhas.push("motor PHP não respondeu: " + (out.stderr || out.stdout).slice(0, 400)); }
    if (php) {
      let difs = 0, lancesN = 0, primeira = null;
      esperado.forEach((e, i) => {
        e.passos.forEach((ps, k) => { lancesN++; const a = JSON.stringify(canon(ps)), b = JSON.stringify(canon(php[i].passos[k]));
          if (a !== b) { difs++; primeira ??= `caso ${i + 1}, lance ${k + 1}: JS ${a.slice(0, 300)} × PHP ${b.slice(0, 300)}`; } });
        for (const ch of ["resultado", "partida"]) if (JSON.stringify(canon(e[ch])) !== JSON.stringify(canon(php[i][ch]))) { difs++; primeira ??= `caso ${i + 1}, ${ch}: JS ${JSON.stringify(canon(e[ch])).slice(0, 300)} × PHP ${JSON.stringify(canon(php[i][ch])).slice(0, 300)}`; }
      });
      ok(lancesN > 10000, `comparação com mais de 10 mil lances (${lancesN})`);
      igual(difs, 0, "motor PHP = motor JS em todos os lances, erros, explicações e resultados" + (primeira ? " · " + primeira : ""));
    }
    const cb = [[[], 6, 2], [null, 6, 4], [[1, 2, 3], 6, 2], [D.PECAS.map(p => p.id), 6, 4], [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 6, 4], [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 5, 2],
      [[5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 99], 7, 2], [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 9, 3], [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0, 2], [[28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18], 3, 4]];
    const cod = `if (!function_exists("texto")) { function texto($v, int $m): string { return mb_substr(trim(preg_replace("/\\s+/u", " ", (string)$v) ?? ""), 0, $m); } } require ${JSON.stringify(join(RAIZ, "../api/_domino.php").replace(/\\/g, "/"))}; echo json_encode(array_map(fn($c) => dmBaralho(['pecas' => $c[0], 'porMao' => $c[1]], $c[2]), json_decode(stream_get_contents(STDIN), true)));`;
    const ob = spawnSync(PHP, ["-r", cod], { input: JSON.stringify(cb), encoding: "utf8" });
    let pb = null; try { pb = JSON.parse(ob.stdout); } catch (e) { falhas.push("dmBaralho não respondeu: " + (ob.stderr || ob.stdout).slice(0, 300)); }
    if (pb) cb.forEach((c, i) => igual(pb[i], M.baralho(...c), `baralho do modelo igual no PHP e no JS (caso ${i + 1})`));
  }
}

/* ---------- 8b. versão 4.0: baralhos dos modelos, missões e gráficos ---------- */
{
  const casosB = [[[], 6, 2], [null, 6, 4], [[1, 2, 3], 6, 2], [D.PECAS.map(p => p.id), 6, 4], [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 6, 4], [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 5, 2],
    [[5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 99], 7, 2], [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 9, 3], [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0, 2], [[28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18], 3, 4]];
  for (const [pecas, pm, j] of casosB) {
    const b = M.baralho(pecas, pm, j), n = b.pecas ? b.pecas.length : 28;
    ok(b.porMao >= 3 && b.porMao <= 7 && b.porMao * j <= n, `baralho ${JSON.stringify(pecas)?.slice(0, 40)} mão ${pm} × ${j}: mão ${b.porMao} cabe em ${n} peças`);
    const r = M.novaRodada({ jogadores: j, ...b }, M.rngSemente(7));
    const todas = [...r.maos.flat(), ...r.dorme];
    igual(todas.length, n, `rodada com o baralho do modelo usa ${n} peças`);
    if (b.pecas) ok(todas.every(id => b.pecas.includes(id)), "só saem peças do modelo");
    ok(r.maos.every(m => m.length === b.porMao), "cada mão com o tamanho calculado");
  }
  globalThis.__casosB = casosB;
  const MI = await import(`../js/gamificacao.js?v=${V}`), G = await import(`../js/graficos.js?v=${V}`);
  const P0 = () => ({ certos: 0, partidas: 0, rodadasVencidas: 0, quiz: { sessoes: 0 }, desafios: { feitos: 0 }, justificativas: 0, classificador: { certos: 0 }, modulos: {} });
  for (let d = 1; d <= 60; d++) {
    const dia = new Date(2026, 11, d), k = MI.chaves(dia), a = MI.sorteio(k.dia), b = MI.sorteio(k.semana, a);
    ok(a[0] !== a[1] && b[0] !== b[1] && !b.some(x => a.includes(x)), `missões de ${k.dia}: duas por período, sem repetir as do dia na semana`);
    igual(MI.sorteio(k.dia), a, "o sorteio da missão é o mesmo em qualquer aparelho");
  }
  const P = P0(), dia = new Date(2026, 11, 26);
  const e0 = MI.estado(P, dia);
  igual(e0.length, 4, "quatro missões (2 do dia, 2 da semana)");
  ok(e0.every(m => m.prog === 0 && !m.feito), "missões começam do zero no dia");
  for (const m of e0) { const t = MI.TIPOS[m.tipo]; if (m.tipo === "encaixes") P.certos += 50; if (m.tipo === "partidas") P.partidas += 5; if (m.tipo === "rodadas") P.rodadasVencidas += 5;
    if (m.tipo === "quiz") P.quiz.sessoes += 5; if (m.tipo === "desafios") P.desafios.feitos += 9; if (m.tipo === "justificativas") P.justificativas += 9; if (m.tipo === "classificar") P.classificador.certos += 20;
    if (m.tipo === "modulos") P.modulos = { a: 1, b: 1, c: 1, d: 1 }; ok(!!t, "tipo de missão conhecido"); }
  let xp = 0; const RealDate = Date;
  globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [2026, 11, 26, 10])); } };
  const novas = MI.verificar(P, v => (xp += v), 100), denovo = MI.verificar(P, v => (xp += v), 100);
  globalThis.Date = RealDate;
  igual(novas.length, 4, "as quatro missões cumpridas são concluídas");
  igual(denovo.length, 0, "missão concluída não dá XP duas vezes");
  igual(xp, 400, "cada missão dá o XP configurado");
  igual(P.missoes.total, 4, "o total de missões concluídas é guardado");
  const svg = G.barras([{ rotulo: "▲ Ácido", valor: 75, detalhe: "3 de 4", cor: G.COR.acido }, { rotulo: "● Base", valor: null }], { titulo: "Teste" });
  ok(/<title>▲ Ácido: 75% · 3 de 4<\/title>/.test(svg) && /sem dados/.test(svg) && /aria-label="Teste"/.test(svg), "gráfico de barras com dica, rótulo e valor vazio");
  const ln = G.linha([{ x: "01/12", y: 40, n: 10 }, { x: "08/12", y: 70, n: 12 }], { titulo: "Evolução" });
  ok((ln.match(/<circle/g) || []).length >= 2 && /70%/.test(ln), "gráfico de linha com pontos e último valor");
  const cal = G.calor([{ rotulo: "Ana" }], [{ rotulo: "Ácido" }, { rotulo: "Base" }], (l, c) => c.rotulo === "Ácido" ? { taxa: 50, n: 4 } : null, { titulo: "Estudante" });
  ok(/50%/.test(cal) && /calor-vazio/.test(cal), "mapa de calor com célula cheia e vazia");
  igual(G.pct(1, 3), 33, "porcentagem arredondada"); igual(G.pct(0, 0), null, "porcentagem sem dados é vazia");
}

/* ---------- 8c. moléculas em 3D e cenas do cotidiano ---------- */
{
  const ML = await import(`../js/moleculas.js?v=${V}`), CO = await import(`../js/cotidiano.js?v=${V}`);
  for (const k of Object.keys(D.COMPOSTOS)) {
    const e = ML.estrutura(k);
    ok(!!e, `${k}: tem modelo 3D`); if (!e) continue;
    const els = new Set(e.atomos.map(a => a.el)), f = M.atomos(k);
    igual([...els].sort(), Object.keys(f).sort(), `${k}: o modelo tem os mesmos elementos da fórmula`);
    if (e.tipo !== "cristal") for (const [el, n] of Object.entries(f)) igual(e.atomos.filter(a => a.el === el).length, n, `${k}: ${n} átomo(s) de ${el} no modelo`);
    let menor = 9; e.atomos.forEach((a, i) => e.atomos.forEach((b, j) => { if (j > i) menor = Math.min(menor, Math.hypot(...a.p.map((x, q) => x - b.p[q]))); }));
    ok(menor >= 0.9, `${k}: nenhum átomo sobreposto (menor distância ${menor.toFixed(2)} Å)`);
    ok(e.ligacoes.every(([i, j, o]) => e.atomos[i] && e.atomos[j] && [0, 1, 2, 3].includes(o)), `${k}: ligações válidas`);
    ok(ML.descrever(k).includes(D.COMPOSTOS[k].nome), `${k}: descrição em texto com o nome`);
    ok(/<svg[\s\S]+<circle/.test(ML.svg2D(k)), `${k}: desenho 2D`);
    ok(["molecular", "ionico", "cristal"].includes(e.tipo), `${k}: tipo de substância`);
  }
  ok(["NaCl", "KCl", "MgO", "CaO", "FeO", "Na2O", "ZnO"].every(k => ML.estrutura(k).tipo === "cristal"), "óxidos e sais binários iônicos aparecem como cristal, não como molécula");
  ok(["HCl", "H2SO4", "CO2", "SO3", "HNO3", "H3PO4", "HCN", "HF", "HI"].every(k => ML.estrutura(k).tipo === "molecular"), "ácidos e óxidos moleculares aparecem como molécula");
  igual(ML.estrutura("CO2").ligacoes.map(l => l[2]), [2, 2], "CO₂ com duas ligações duplas");
  igual(ML.estrutura("HCN").ligacoes.map(l => l[2]).sort(), [1, 3], "HCN com ligação tripla C≡N");
  for (const c of CO.CENAS) {
    ok(c.subs.length && c.subs.every(f => D.COMPOSTOS[f]), `cena ${c.id}: substâncias do dominó`);
    ok(c.alt && c.texto.length > 80 && D.FUNCOES[c.f], `cena ${c.id}: texto, descrição da imagem e função`);
    ok(/<svg[\s\S]+data-mol3d/.test(CO.cenaHTML(c)), `cena ${c.id}: ilustração e botão do 3D`);
  }
  ok(D.ORDEM_FUNCOES.every(f => CO.CENAS.some(c => c.f === f)), "há cenas do cotidiano das quatro funções");
}

/* ---------- 8d. versão 5.0: camadas eletrônicas, laboratório, mesa 3D e cartões ---------- */
{
  const LB = await import(`../js/lab.js?v=${V}`), ML_ELEM = (await import(`../js/moleculas.js?v=${V}`)).ELEM;
  // distribuição eletrônica dos 118 elementos
  for (const e of TP.TABELA) {
    const d = TP.distribuicao(e.z), soma = d.camadas.reduce((a, b) => a + b, 0);
    ok(soma === e.z, `${e.simbolo}: elétrons somam Z`);
    ok(d.camadas.every((q, i) => q <= 2 * (i + 1) ** 2 && q >= 0), `${e.simbolo}: nenhuma camada passa de 2n²`);
    ok(d.camadas[d.camadas.length - 1] <= 8 || e.z === 46, `${e.simbolo}: a última camada tem no máximo 8 elétrons`);
    ok(d.camadas.length === e.periodo || e.z === 46, `${e.simbolo}: número de camadas = período (o Pd, 4d¹⁰ 5s⁰, é a exceção)`);
    ok(d.subniveis.every(([s, q]) => q <= { s: 2, p: 6, d: 10, f: 14 }[s[1]]), `${e.simbolo}: subníveis dentro da capacidade`);
  }
  const cam = s => TP.distribuicao(TP.POR_SIMBOLO[s].z).camadas.join("-");
  igual(["H", "Na", "Cl", "Fe", "Cr", "Cu", "Pd", "Ag", "Au", "Pt", "La", "Gd", "U", "Lr", "Og"].map(cam),
    ["1", "2-8-1", "2-8-7", "2-8-14-2", "2-8-13-1", "2-8-18-1", "2-8-18-18", "2-8-18-18-1", "2-8-18-32-18-1", "2-8-18-32-17-1", "2-8-18-18-9-2", "2-8-18-25-9-2", "2-8-18-32-21-9-2", "2-8-18-32-32-8-3", "2-8-18-32-32-18-8"], "camadas de elementos conferidos (NIST)");
  igual(TP.distribuicao(26).texto, "1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d⁶", "Fe pelo diagrama de Pauling");
  ok(TP.distribuicao(110).prevista && !TP.distribuicao(103).prevista, "a partir do Z 104 a distribuição é marcada como prevista");
  // ensaios da bancada: as 28 substâncias, valores coerentes com a função
  igual(LB.FORMULAS_LAB.slice().sort(), D.PECAS.map(p => p.formula).sort(), "a bancada tem as 28 substâncias das peças");
  for (const f of LB.FORMULAS_LAB) {
    const e = LB.ENSAIOS[f], fn = D.COMPOSTOS[f].funcao;
    ok(e.ph >= 0 && e.ph <= 14 && [0, 1, 2, 3].includes(e.luz) && ["solúvel", "pouco solúvel", "insolúvel", "reage"].includes(e.sol) && e.obs && e.ions, `${f}: ensaio completo`);
    if (fn === "acido") ok(e.ph < 7 && e.luz > 0, `${f}: ácido deixa o meio ácido e conduz`);
    if (fn === "base" && e.sol === "solúvel") ok(e.ph > 7 && e.luz > 0, `${f}: base solúvel deixa o meio básico`);
    if (fn === "base" && e.sol === "insolúvel") ok(e.ph === 7 && e.luz === 0, `${f}: base insolúvel não muda o indicador`);
    if (e.sol === "insolúvel") ok(e.luz === 0, `${f}: o que não dissolve não acende a lâmpada`);
    ok(LB.conclusao(f).length > 80, `${f}: conclusão explicada`);
  }
  ok(LB.ENSAIOS.CO2.ph < 7 && D.COMPOSTOS.CO2.funcao === "oxido" && /produto da reação/.test(LB.conclusao("CO2")), "CO₂: meio ácido, mas é óxido (explicação diz por quê)");
  ok(LB.ENSAIOS.Na2CO3.ph > 7 && /hidrólise/.test(LB.conclusao("Na2CO3")), "Na₂CO₃: sal com solução básica (hidrólise)");
  // experimentos: os mesmos átomos em todas as etapas, cargas somam zero, ligações válidas, sem átomos encavalados
  ok(LB.EXPERIMENTOS.length >= 5 && new Set(LB.EXPERIMENTOS.map(e => e.id)).size === LB.EXPERIMENTOS.length, "5 experimentos com id único");
  for (const ex of LB.EXPERIMENTOS) {
    ok(ex.atomos.every(a => a.el in ML_ELEM), `${ex.id}: elementos com cor e raio`);
    ex.etapas.forEach((et, k) => {
      ok(et.pos.length === ex.atomos.length && et.pos.every(p => p.length === 3 && p.every(Number.isFinite)), `${ex.id} etapa ${k + 1}: uma posição por átomo`);
      ok(Object.values(et.q).reduce((a, b) => a + b, 0) === 0, `${ex.id} etapa ${k + 1}: cargas somam zero`);
      ok(et.lig.every(([i, j, o]) => i !== j && i < ex.atomos.length && j < ex.atomos.length && [0, 1, 2, 3].includes(o)), `${ex.id} etapa ${k + 1}: ligações válidas`);
      ok(et.rot.every(r => r.i < ex.atomos.length && r.txt), `${ex.id} etapa ${k + 1}: rótulos válidos`);
      let menor = 99; for (let i = 0; i < et.pos.length; i++) for (let j = i + 1; j < et.pos.length; j++) menor = Math.min(menor, Math.hypot(...et.pos[i].map((v, c) => v - et.pos[j][c])));
      ok(menor >= 0.55, `${ex.id} etapa ${k + 1}: átomos não se encavalam (${menor.toFixed(2)})`);
      ok(et.titulo && et.texto.length > 40, `${ex.id} etapa ${k + 1}: texto da etapa`);
    });
    // covalências (ordem ≥ 1) de cada H: no máximo uma
    ex.etapas.forEach((et, k) => ex.atomos.forEach((a, i) => { if (a.el === "H") ok(et.lig.filter(([x, y, o]) => o > 0 && (x === i || y === i)).length <= 1, `${ex.id} etapa ${k + 1}: H com uma ligação só`); }));
  }
  const nt = LB.experimento("neutra"); ok(nt.etapas[2].rot.some(r => r.txt === "Na⁺") && Object.keys(nt.etapas[2].q).length === 2, "neutralização: sobram só Na⁺ e Cl⁻ com carga");
  // mesa 3D
  for (const n of [1, 6, 7, 8, 15, 28]) for (const pl of [4, 7]) {
    const L = LB.layoutMesa(n, pl); ok(L.length === n, `mesa ${n}/${pl}: uma posição por peça`);
    let menor = 99; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) menor = Math.min(menor, Math.hypot(L[i].x - L[j].x, L[i].z - L[j].z));
    ok(n === 1 || menor >= 1.45, `mesa ${n}/${pl}: peças sem sobreposição`);
    for (let i = 1; i < n; i++) ok(Math.hypot(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z) <= 2.2, `mesa ${n}/${pl}: peça ${i + 1} encosta na anterior`);
  }
  // cartões: 28 marcadores únicos, na ordem das peças
  ok(LB.CARTOES.length === 28 && new Set(LB.CARTOES).size === 28 && LB.CARTOES.every((f, i) => LB.marcadorDe(f) === i && LB.formulaDoMarcador(i) === f), "28 cartões com marcadores únicos");
  ok(/ARUCO_MIP_36h12/.test(ler("lib/aruco/aruco.js")) && /ARUCO_MIP_36h12/.test(ler("js/cartoes.js")), "biblioteca ArUco no lib/ e no leitor");
  // captura (foto e vídeo) em toda cena imersiva nova
  ok(/barraCaptura/.test(ler("js/cartoes.js")) && /ligarBarra/.test(ler("js/telas3.js")) && /ligarBarra/.test(ler("js/mesa3d.js")) && /ligarBarra/.test(ler("js/atomo.js")), "foto e gravação no leitor e nas cenas 3D novas");
}

/* ---------- 8e. versão 6.0: validação, acessibilidade e relatório científico ---------- */
{
  await import("../../valida/instrumentos.js"); await import("../../valida/bancos.js");
  const I = globalThis.GV_INST, p = { id: "domino", nome: "Dominó Inorgânico", categoria: "B", ficha: {} };
  const qs = I.montar("preteste", p), sub = s => s.replace(/[₀-₉]/g, c => "0123456789"["₀₁₂₃₄₅₆₇₈₉".indexOf(c)]);
  igual(qs.length, 12, "pré-teste do Dominó com 12 questões");
  igual(I.montar("posteste", p).map(q => q.t + q.correta), qs.map(q => q.t + q.correta), "pós-teste igual ao pré-teste");
  const Q = Object.fromEntries(qs.map(q => [q.c, q])), fn = f => (D.COMPOSTOS[sub(f)] || {}).funcao, certa = q => q.ops[q.correta];
  ok(fn(certa(Q.T1)) === "acido" && Q.T1.ops.filter(o => fn(o) === "acido").length === 1, "T1: só uma alternativa é ácido");
  ok(fn("CaCO₃") === "sal" && certa(Q.T3) === "sal", "T3: CaCO₃ é sal");
  ok(fn(certa(Q.T4)) === "oxido" && Q.T4.ops.filter(o => fn(o) === "oxido").length === 1, "T4: só uma alternativa é óxido");
  ok(fn("CaO") === "oxido" && /óxido/.test(certa(Q.T10)), "T10: CaO é óxido");
  ok(fn(certa(Q.T12)) !== "sal" && Q.T12.ops.filter(o => fn(o) === "sal").length === 3, "T12: a resposta é a única que não é sal");
  ok(Q.T9.ops.map(o => o.split(" — ")).filter(([f, x]) => D.FUNCOES[fn(x)] && D.FUNCOES[fn(x)].nome === f).length === 1 && Q.T9.correta === 0, "T9: só o par certo combina");
  igual(String(new Set(sub("H₂SO₄").match(/[A-Z][a-z]?/g)).size), certa(Q.T7), "T7: elementos do H₂SO₄");
  igual(String(D.ELEMENTOS.Na.z + D.ELEMENTOS.Cl.z), certa(Q.T8), "T8: soma dos Z do NaCl");
  ok(qs.every(q => q.ops.length === 4 && new Set(q.ops).size === 4 && q.correta >= 0 && q.correta < 4), "questões com 4 alternativas diferentes");
  ok(qs.map(q => q.correta).filter((v, i, a) => a.indexOf(v) === i).length >= 3, "gabarito não fica sempre na mesma letra");
  const dif = I.montar("dificuldades", p)[0]; ok(dif.original && dif.justificativa && dif.linhas.length >= 10, "Antevisão com conteúdos do Dominó e adaptação registrada");
  ok(I.montar("acessibilidade", p).some(i => i.tipo === "matriz" && i.linhas.some(l => /^2\.5\.8/.test(l))), "checklist WCAG 2.2 com o 2.5.8");

  const T4 = await import(`../js/telas4.js?v=${V}`);
  ok(Math.abs(T4.contraste([0, 0, 0], [255, 255, 255]) - 21) < 1e-9 && Math.abs(T4.contraste([118, 118, 118], [255, 255, 255]) - 4.54) < .01, "cálculo de contraste das WCAG");
  const rotasApp = [...ler("js/app.js").matchAll(/^\s*(?:const ROTAS = \{)?\s*([a-z]+):/gm)].map(m => m[1]), rotasTxt = ler("js/app.js").slice(ler("js/app.js").indexOf("const ROTAS"), ler("js/app.js").indexOf("const semConsulta"));
  ok(T4.ROTAS_AUDITORIA.every(r => new RegExp("\\b" + r.replace("*", "").split("/")[0] + ":").test(rotasTxt)), "a auditoria só visita rotas que existem");
  ok(["validacao", "acessibilidade", "relatorio"].every(r => new RegExp(r + ":").test(rotasTxt)), "rotas da 6.0 registradas");
  ok(/href="#\/validacao"/.test(html0) && /href="#\/acessibilidade"/.test(html0), "menu com Validação e Acessibilidade");
  ok(T4.RECURSOS.length === 19 && T4.RECURSOS.every(([, s]) => ["sim", "parte", "nao", "na"].includes(s)), "os 19 recursos da spec com situação");
  ok(Object.keys(T4.CRITERIOS).every(c => c === "rob" || /^\d\.\d\.\d+$/.test(c)), "critérios WCAG com número");
  // relatório: todas as seções, sem "undefined" nem "NaN", com e sem dados
  const srv = { resumo: { estudantes: 3, partidas: 4, certos: 30, erros: 10 }, estrutura: { mesas_concluidas: 2, mesas_online: 1, salas: 1, turmas: 1, professores: 1, contas_com_progresso: 5 },
    por_funcao: D.ORDEM_FUNCOES.map((f, i) => ({ funcao: f, certos: 5 + i, erros: i })), compostos: [{ formula: "HCl", funcao: "acido", certos: 2, erros: 3 }], evolucao: [{ semana: "2026-12-21", certos: 30, erros: 10 }] };
  const aud = { em: "2026-12-26T10:00:00Z", largura: 390, tema: "claro", completa: true, pagina: [], rotas: [{ r: "inicio", ach: [{ c: "2.5.8", t: "x" }] }] };
  for (const [nome, cfg] of [["com dados", { srv, val: { publico: { versao: "6.0", em: "2026-12-26", indicadores: [{ nome: "SUS", txt: "80", n: 12 }] } }, aud }], ["sem dados", { srv: null, erroSrv: "sem conexão", val: { publico: null, etapas: {} }, aud: null }]]) {
    const h = T4.relatorioHTML({ de: "", ate: "", versao: "6.0.0", ...cfg });
    ok([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every(k => h.includes(`<h2>${k}.`)), `relatório ${nome}: 10 seções`);
    ok(!/undefined|NaN|\[object/.test(h), `relatório ${nome}: sem undefined/NaN`);
  }
  ok(/menos de 5/.test(T4.relatorioHTML({ srv, val: null, aud: null, versao: "6.0.0" })), "relatório avisa amostra pequena");
  ok(/Nenhum resultado foi publicado/.test(T4.publicadoHTML({ publico: null, etapas: {} })), "sem publicação, nenhum número");
  ok(/case 'relatorio_produto'/.test(ler("../api/domino.php")) && /exigirAdmin\(\);\s*\$f = \['de'/.test(ler("../api/domino.php")), "relatório do produto só para o administrador");
  ok(/"bancos"/.test(ler("../valida/carregar.js")), "o Valida carrega o banco dos produtos");
}

/* ---------- 9. carimbos ?v= e páginas ---------- */
const js = readdirSync(join(RAIZ, "js")).map(f => ler("js/" + f)).join("\n"), html = ler("index.html");
const carimbos = new Set([...js.matchAll(/"\.\/\w+\.js\?v=(\w+)/g), ...html.matchAll(/(?:app\.js|domino\.css)\?v=(\w+)/g)].map(m => m[1]));
igual([...carimbos], [V], "o mesmo ?v= em todos os módulos e na página");
ok(/auth\.js\?v=20/.test(html) && /auth\.js\?v=20/.test(ler("editar.html")), "páginas novas usam auth.js?v=20");
ok(["acessos.html", "contato.html"].every(f => /projeto-paginas\.js\?v=10/.test(ler(f))), "acessos e contato usam projeto-paginas.js?v=10");
ok(/linhas: \[\[1, "Tecnologias Educacionais e Jogos"\], \[4, /.test(html), "faixa mostra as Linhas 1 e 4");
ok(/10\.31692\/978-85-85074-05-0\.51-59/.test(html), "rodapé com o DOI do capítulo");

/* ---------- 10. funcionar sem internet (PWA) ---------- */
{
  const sw = ler("sw.js"), mods = [...sw.match(/const MODULOS = \[([^\]]+)\]/)[1].matchAll(/"(\w+)"/g)].map(m => m[1]);
  const locais = readdirSync(join(RAIZ, "js")).filter(f => f.endsWith(".js")).map(f => f.replace(/\.js$/, ""));
  igual(locais.filter(m => !mods.includes(m)), [], "todo módulo de js/ está na lista do sw.js");
  const arqs = [...sw.match(/const ARQUIVOS = \[([\s\S]*?)\];/)[1].matchAll(/["`]([^"`]+)["`]/g)].map(m => m[1].replace(/\?.*$/, "")).filter(a => a && a !== "./" && !a.includes("${") && a.includes("."));
  arqs.push(...[...sw.match(/\.\.\.\[([^\]]+)\]\.map\(m => `([^$]+)\$\{m\}\.js/)].slice(1).reduce((l, g, i, v) => i ? l : [...g.matchAll(/"(\w+)"/g)].map(m => v[1] + m[1] + ".js"), []));
  const faltam = arqs.filter(a => { try { readFileSync(join(RAIZ, a)); return false; } catch { return true; } });
  igual(faltam, [], "todo arquivo guardado pelo sw.js existe");
  const man = JSON.parse(ler("manifest.webmanifest"));
  ok(man.icons.length >= 2 && man.icons.every(i => { try { readFileSync(join(RAIZ, i.src)); return true; } catch { return false; } }), "ícones do manifesto existem");
  ok(new RegExp("sw\\.js\\?v=" + V).test(ler("js/offline.js")), "o sw.js é registrado com o mesmo ?v=");
  ok(/rel="manifest"/.test(html) && /id="offAviso"/.test(html), "a página liga o manifesto e o aviso sem internet");
  const { spawnSync } = await import("node:child_process");
  const conf = spawnSync(process.execPath, [join(RAIZ, "..", "ferramentas", "conferir-offline.mjs"), "dominoinorganico"], { encoding: "utf8" });
  ok(conf.status === 0, "conferir-offline: tudo o que as páginas importam está no sw.js\n" + conf.stdout);
}

console.log(falhas.length ? `❌ ${falhas.length} de ${n} testes falharam:\n - ` + falhas.join("\n - ") : `✅ ${n} testes passaram (${rodadas} rodadas simuladas: ${JSON.stringify(tipos)}).`);
process.exit(falhas.length ? 1 : 0);
