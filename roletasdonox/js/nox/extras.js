/* Roletas do NOX · as perguntas criadas para a versão 2.0: seis temas (NOX de substâncias do dia a dia) e os níveis 4 (oxirredução) e 5 (eletroquímica).
   As respostas saem de conta: o NOX, de quimica.js; quem oxida e quem reduz, da comparação dos dois lados da reação; a ddp, dos potenciais. Sem DOM. */
import { ler, calcular, resolver, formulaHTML, formulaFala, nomeDe, sinal } from "./quimica.js";
import * as ORI from "./cartas.js";

const CORES = { 1: "verde", 2: "azul", 3: "roxo" };
/* Fe2O3 → Fe₂O₃; SO4, −2 → SO₄²⁻ */
export const escrito = (f, q = 0) => f.replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]) + (q ? (Math.abs(q) > 1 ? "⁰¹²³⁴⁵⁶⁷⁸⁹"[Math.abs(q)] : "") + (q > 0 ? "⁺" : "⁻") : "");
const do_ = e => `${e === "Ag" ? "da" : "do"} ${nomeDe(e)}`, o_ = e => `${e === "Ag" ? "a" : "o"} ${nomeDe(e)}`, M_ = t => t[0].toUpperCase() + t.slice(1), eletrons = n => `${n} ${n === 1 ? "elétron" : "elétrons"}`;

/* [fórmula, elemento perguntado, carga, vale (1, 2 ou 3), onde aparece] */
export const TEMAS = {
  agua: [["O2", "O", 0, 1, "O gás oxigênio é cerca de um quinto do ar."], ["N2", "N", 0, 1, "O gás nitrogênio é a maior parte do ar."], ["O3", "O", 0, 1, "O ozônio da estratosfera absorve parte da radiação ultravioleta do Sol."], ["Cl", "Cl", -1, 1, "O íon cloreto é o mais abundante na água do mar."],
    ["H2O", "O", 0, 2, "Água, dos rios às nuvens."], ["CO2", "C", 0, 2, "O gás carbônico participa do efeito estufa."], ["H2O", "H", 0, 2, "Água, dos rios às nuvens."],
    ["HClO", "Cl", 0, 3, "O ácido hipocloroso desinfeta a água tratada com cloro."], ["SO2", "S", 0, 3, "O dióxido de enxofre sai da queima de combustíveis com enxofre."], ["NO2", "N", 0, 3, "O dióxido de nitrogênio é um gás marrom da poluição do ar."], ["SO4", "S", -2, 3, "O íon sulfato é comum na água do mar."]],
  metais: [["Fe", "Fe", 0, 1, "O ferro é o principal metal do prego."], ["Cu", "Cu", 0, 1, "O cobre está nos fios elétricos."], ["Al", "Al", 0, 1, "O alumínio está nas latas de bebida."], ["Fe", "Fe", 3, 1, "O íon ferro(III) está na ferrugem."],
    ["ZnO", "Zn", 0, 2, "O óxido de zinco se forma na superfície do zinco exposto ao ar."], ["Al2O3", "Al", 0, 2, "Uma camada fina deste óxido protege o alumínio."], ["Fe2O3", "Fe", 0, 2, "É o composto da hematita, um minério de ferro."],
    ["Cu2O", "Cu", 0, 3, "É o composto da cuprita, um minério de cobre."], ["Cr2O3", "Cr", 0, 3, "Dá a cor de um pigmento verde."], ["TiO2", "Ti", 0, 3, "É o pigmento branco de muitas tintas."], ["SnO2", "Sn", 0, 3, "É o composto da cassiterita, um minério de estanho."]],
  saude: [["Na", "Na", 1, 1, "O íon sódio participa dos impulsos nervosos."], ["K", "K", 1, 1, "O íon potássio participa do trabalho dos músculos."], ["Ca", "Ca", 2, 1, "O íon cálcio participa da contração dos músculos."], ["Fe", "Fe", 2, 1, "O íon ferro(II) está na hemoglobina do sangue."],
    ["NaCl", "Cl", 0, 2, "O soro fisiológico é uma solução de cloreto de sódio."], ["HCl", "Cl", 0, 2, "O ácido clorídrico está no suco gástrico."], ["NaF", "F", 0, 2, "O fluoreto de sódio está em cremes dentais."],
    ["H2O2", "O", 0, 3, "É a substância da água oxigenada."], ["NaHCO3", "C", 0, 3, "O bicarbonato de sódio é usado como antiácido."], ["BaSO4", "S", 0, 3, "O sulfato de bário é contraste em radiografias do sistema digestório."], ["N2O", "N", 0, 3, "O óxido nitroso é um gás usado em sedação no consultório do dentista."]],
  casa: [["Al", "Al", 0, 1, "O papel-alumínio é feito deste metal."], ["Fe", "Fe", 0, 1, "A esponja de aço é quase toda de ferro."], ["Na", "Na", 1, 1, "O íon sódio está no sal de cozinha."], ["Cl", "Cl", -1, 1, "O íon cloreto está no sal de cozinha."],
    ["NaCl", "Na", 0, 2, "É o sal de cozinha."], ["NaOH", "Na", 0, 2, "É a soda cáustica, usada para fazer sabão. Ela queima a pele."], ["NH3", "N", 0, 2, "A amônia está em alguns produtos de limpeza."],
    ["NaClO", "Cl", 0, 3, "É a substância da água sanitária."], ["NaHCO3", "C", 0, 3, "O bicarbonato está no fermento químico."], ["Na2CO3", "C", 0, 3, "É a barrilha, usada em sabões em pó."], ["KIO3", "I", 0, 3, "É uma fonte de iodo que se põe no sal de cozinha."], ["H3PO4", "P", 0, 3, "O ácido fosfórico está em refrigerantes de cola."]],
  solo: [["N2", "N", 0, 1, "O nitrogênio do ar precisa ser fixado para as plantas o usarem."], ["S", "S", 0, 1, "O enxofre em pó é usado contra fungos nas plantas."], ["K", "K", 1, 1, "As plantas absorvem o potássio como íon."], ["Mg", "Mg", 2, 1, "O íon magnésio está na clorofila."],
    ["CaO", "Ca", 0, 2, "A cal virgem pode corrigir a acidez do solo."], ["KCl", "K", 0, 2, "O cloreto de potássio é um fertilizante."], ["NH3", "N", 0, 2, "A amônia é matéria-prima de fertilizantes."],
    ["CaCO3", "C", 0, 3, "É a substância principal do calcário."], ["NO3", "N", -1, 3, "O íon nitrato é uma forma de nitrogênio que as plantas absorvem."], ["PO4", "P", -3, 3, "O íon fosfato está nos fertilizantes fosfatados."], ["KNO3", "N", 0, 3, "O nitrato de potássio é um fertilizante."], ["CaSO4", "S", 0, 3, "O sulfato de cálcio é a base do gesso agrícola."]],
  energia: [["H2", "H", 0, 1, "O gás hidrogênio alimenta as células a combustível."], ["Zn", "Zn", 0, 1, "O zinco é o ânodo da pilha comum."], ["Li", "Li", 1, 1, "O íon lítio se move dentro da bateria do celular."], ["Pb", "Pb", 0, 1, "O chumbo é um dos eletrodos da bateria de carro."],
    ["ZnO", "Zn", 0, 2, "Forma-se quando a pilha alcalina é usada."], ["PbO2", "Pb", 0, 2, "O dióxido de chumbo é um dos eletrodos da bateria de carro."], ["H2O", "H", 0, 2, "A água é o produto da célula a combustível de hidrogênio."],
    ["MnO2", "Mn", 0, 3, "O dióxido de manganês recebe elétrons na pilha comum."], ["H2SO4", "S", 0, 3, "O ácido sulfúrico é o eletrólito da bateria de carro."], ["PbSO4", "Pb", 0, 3, "Forma-se quando a bateria de carro descarrega."], ["CH4", "C", 0, 3, "O metano é a maior parte do gás natural."]]
};
const doTema = (tema, [f, el, carga, mult, onde], i) => {
  const { partes, grupos } = ler(f), alvo = partes.findIndex(p => p[0] === el), C = calcular(partes, carga, grupos, f), certa = C.nox.get(el), id = `${tema}-${i + 1}`;
  return { id, chave: id, monte: `${tema}:${mult}`, cor: CORES[mult], mult, partes, alvo, carga, el, certa, onde, texto: escrito(f, carga), conta: partes.length > 1 && C.incognita !== el ? { ...C, passos: [...C.passos, `A pergunta é sobre ${o_(el)}: o NOX é ${sinal(certa)}.`] } : C };
};

/* nível 4: [reagentes, produtos, onde aparece]; cada espécie é [coeficiente, fórmula, carga] */
export const REACOES = [
  [[[1, "Zn"], [1, "Cu", 2]], [[1, "Zn", 2], [1, "Cu"]], "É a reação da pilha de Daniell."],
  [[[2, "Mg"], [1, "O2"]], [[2, "MgO"]], "O magnésio queima com uma luz branca muito forte."],
  [[[1, "Fe"], [1, "Cu", 2]], [[1, "Fe", 2], [1, "Cu"]], "Acontece com palha de aço em solução de sulfato de cobre."],
  [[[1, "Cu"], [2, "Ag", 1]], [[1, "Cu", 2], [2, "Ag"]], "A prata se deposita sobre o fio de cobre."],
  [[[1, "Zn"], [2, "H", 1]], [[1, "Zn", 2], [1, "H2"]], "O zinco reage com ácido e forma bolhas de hidrogênio."],
  [[[1, "Fe2O3"], [3, "CO"]], [[2, "Fe"], [3, "CO2"]], "É uma das reações do alto-forno, que produz ferro."],
  [[[1, "CH4"], [2, "O2"]], [[1, "CO2"], [2, "H2O"]], "É a queima do gás natural."],
  [[[2, "Na"], [1, "Cl2"]], [[2, "NaCl"]], "Forma o sal de cozinha."],
  [[[2, "H2"], [1, "O2"]], [[2, "H2O"]], "É a reação da célula a combustível."],
  [[[4, "Al"], [3, "O2"]], [[2, "Al2O3"]], "Forma a camada que protege o alumínio."],
  [[[1, "Cl2"], [2, "I", -1]], [[2, "Cl", -1], [1, "I2"]], "O cloro desloca o iodo."],
  [[[1, "Fe2O3"], [2, "Al"]], [[1, "Al2O3"], [2, "Fe"]], "É a termita, usada para soldar trilhos."],
  [[[1, "N2"], [3, "H2"]], [[2, "NH3"]], "É a produção industrial da amônia."],
  [[[2, "H2O"]], [[2, "H2"], [1, "O2"]], "É a eletrólise da água."],
  [[[1, "HCl"], [1, "NaOH"]], [[1, "NaCl"], [1, "H2O"]], "É a neutralização de um ácido por uma base."],
  [[[1, "CaCO3"]], [[1, "CaO"], [1, "CO2"]], "É a produção da cal a partir do calcário."],
  [[[1, "Ag", 1], [1, "Cl", -1]], [[1, "AgCl"]], "Forma um sólido branco, o cloreto de prata."]
];
export const reacaoTxt = ([a, b]) => [a, b].map(L => L.map(([n, f, q]) => (n > 1 ? n + " " : "") + escrito(f, q)).join(" + ")).join(" → ");
/* o NOX de cada elemento antes e depois; { oxida, reduz } com o número de elétrons, ou null se nada muda */
export function analisar([a, b]){
  const lado = L => { const m = new Map(); L.forEach(([n, f, q = 0]) => { const r = resolver(f, q); r.partes.forEach(([e, k]) => { const v = r.nox.get(e), x = m.get(e); if (x && x.v !== v) throw new Error(`${e} tem dois NOX em ${reacaoTxt([a, b])}`); m.set(e, { v, n: (x ? x.n : 0) + n * k }); }); }); return m; }, A = lado(a), B = lado(b), carga = L => L.reduce((s, [n, , q = 0]) => s + n * q, 0);
  if (A.size !== B.size || [...A].some(([e, x]) => !B.has(e) || B.get(e).n !== x.n) || carga(a) !== carga(b)) throw new Error("reação sem balanço: " + reacaoTxt([a, b]));
  const D = [...A].map(([e, x]) => ({ e, de: x.v, para: B.get(e).v, atomos: x.n, n: Math.abs(B.get(e).v - x.v) * x.n })), ox = D.filter(d => d.para > d.de), red = D.filter(d => d.para < d.de);
  if (!ox.length && !red.length) return { elementos: [...A.keys()], oxida: null, reduz: null };
  if (ox.length !== 1 || red.length !== 1 || ox[0].n !== red[0].n) throw new Error("elétrons não fecham: " + reacaoTxt([a, b]));
  return { elementos: [...A.keys()], oxida: ox[0], reduz: red[0] };
}
const daEscolha = (base, i, mult, q, A, certa, passos, D, x) => ({ id: `${base}-${i}`, chave: `${base}-${i}`, monte: `${base}:${mult}`, cor: CORES[mult], mult, q, A, certa: A.indexOf(certa), partes: [], carga: 0, conta: { passos }, D, ...x });
const REDOX = [];
REACOES.forEach((R, k) => {
  const X = analisar(R), texto = reacaoTxt(R), onde = R[2], { oxida: o, reduz: r } = X, poe = (mult, q, A, certa, fim, D) => REDOX.push(daEscolha("redox", REDOX.length + 1, mult, q, A, certa, [...muda, ...(fim ? [fim] : [])], D, { texto, onde }));
  const muda = o ? [`O NOX ${do_(o.e)} vai de ${sinal(o.de)} para ${sinal(o.para)}: aumentou, então houve oxidação.`, `O NOX ${do_(r.e)} vai de ${sinal(r.de)} para ${sinal(r.para)}: diminuiu, então houve redução.`] : [`Os NOX são os mesmos dos dois lados: ${X.elementos.map(e => { const v = R[0].map(([, f, q = 0]) => resolver(f, q).nox.get(e)).find(v => v !== undefined); return `${e} ${sinal(v)}`; }).join(", ")}.`];
  if (!o || k % 2) poe(1, "Esta reação é uma oxirredução?", ["Sim", "Não"], o ? "Sim" : "Não", o ? "Se o NOX muda, é uma oxirredução." : "Nenhum NOX mudou: não é uma oxirredução.", ["Compare o NOX de cada elemento antes e depois da seta.", "Lembre: em uma substância simples, o NOX é zero.", "Se pelo menos um elemento muda de NOX, é uma oxirredução."]);
  if (!o) return;
  const [d, tipo] = k % 2 ? [o, "Oxidação"] : [r, "Redução"]; poe(1, `O NOX ${do_(d.e)} vai de ${sinal(d.de)} para ${sinal(d.para)}. O que houve com ele?`.replace("com ele", d.e === "Ag" ? "com ela" : "com ele"), ["Oxidação", "Redução"], tipo, "", ["O NOX aumentou ou diminuiu?", "O elétron é negativo: quem ganha elétrons fica com o NOX menor.", "Quem perde elétrons se oxida. Quem ganha elétrons se reduz."]);
  const E = X.elementos.map(e => M_(nomeDe(e))), oE = M_(nomeDe(o.e)), rE = M_(nomeDe(r.e)), dE = t => ["Escreva o NOX de cada elemento dos dois lados da seta.", "Comece pelas substâncias simples (NOX zero) e pelos íons de um átomo só (NOX igual à carga).", t];
  poe(2, "Qual elemento se oxida?", E, oE, "", dE("Oxidar é perder elétrons: o NOX aumenta.")); poe(2, "Qual elemento se reduz?", E, rE, "", dE("Reduzir é ganhar elétrons: o NOX diminui."));
  if (R[0].length > 1) { const S = [...R[0], R[1][0]].map(([, f, q]) => escrito(f, q)), com = e => { const [, f, q] = R[0].find(([, f]) => ler(f).partes.some(p => p[0] === e)); return escrito(f, q); }, dA = t => ["Ache primeiro quem se oxida e quem se reduz.", "O agente é a espécie inteira, e ela está antes da seta.", t];
    k % 2 ? poe(3, "Qual é o agente redutor?", S, com(o.e), `O agente redutor é quem cede elétrons: ${com(o.e)}.`, dA("O agente redutor se oxida: ele cede elétrons.")) : poe(3, "Qual é o agente oxidante?", S, com(r.e), `O agente oxidante é quem recebe elétrons: ${com(r.e)}.`, dA("O agente oxidante se reduz: ele recebe elétrons.")); }
  const N = [...new Set([o.n, o.n * 2, o.n > 1 && o.n % 2 === 0 ? o.n / 2 : o.n + 2])].sort((a, b) => a - b).map(String);
  poe(3, "Com estes coeficientes, quantos elétrons passam de um elemento para o outro?", N, String(o.n), `São ${o.atomos} ${o.atomos === 1 ? "átomo" : "átomos"} ${do_(o.e)}, e cada um perde ${eletrons(Math.abs(o.para - o.de))}: ${o.atomos} × ${Math.abs(o.para - o.de)} = ${o.n}.`, ["Veja de quanto o NOX muda em um átomo.", "Multiplique pelo número de átomos: conte o índice e o coeficiente.", "Os elétrons perdidos e os ganhos são o mesmo número. Use um para conferir o outro."]);
});

/* nível 5: potenciais padrão de redução, em volts, a 25 °C (valores usuais dos livros de Química Geral) */
export const E0 = { Mg: [-2.37, 2], Al: [-1.66, 3], Zn: [-0.76, 2], Fe: [-0.44, 2], Pb: [-0.13, 2], Cu: [0.34, 2], Ag: [0.8, 1] };
export const PARES = [["Zn", "Cu"], ["Cu", "Ag"], ["Fe", "Cu"], ["Mg", "Cu"], ["Zn", "Ag"], ["Al", "Cu"], ["Mg", "Zn"], ["Zn", "Fe"], ["Pb", "Cu"], ["Fe", "Ag"]];
export const volts = v => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(2).replace(".", ",")} V`;
const PILHA = [], põe = (mult, q, A, certa, passos, D, x) => PILHA.push(daEscolha("pilha", PILHA.length + 1, mult, q, A, certa, passos, D, x));
PARES.forEach(([a, b], k) => {
  const P = [a, b].sort((x, y) => nomeDe(x).localeCompare(nomeDe(y), "pt")), [Ea] = E0[a], [Ec] = E0[b], N = e => M_(nomeDe(e)), texto = `Pilha de ${nomeDe(P[0])} e ${nomeDe(P[1])}`, onde = P.map(e => `E°(${escrito(e, E0[e][1])}/${e}) = ${volts(E0[e][0])}`).join("; ") + ".", x = { texto, onde };
  const base = [`O maior potencial de redução é o ${do_(b)}: ele se reduz e é o cátodo.`.replace("ele se", b === "Ag" ? "ela se" : "ele se"), `${M_(o_(a))} se oxida e é o ânodo.`];
  if (k % 2 === 0) põe(1, "Qual metal é o ânodo desta pilha?", P.map(N), N(a), base, ["O ânodo é onde acontece a oxidação.", "O valor E° mede a tendência de a espécie se reduzir.", "O metal com o menor E° se oxida."], x);
  else põe(1, "Qual metal é o cátodo desta pilha?", P.map(N), N(b), base, ["O cátodo é onde acontece a redução.", "O valor E° mede a tendência de a espécie se reduzir.", "O par com o maior E° se reduz."], x);
  const V = (p, q) => `${M_(do_(p))} para ${o_(q)}`; if (k % 2) põe(2, "No fio, para onde vão os elétrons?", [V(P[0], P[1]), V(P[1], P[0])], V(a, b), [...base, "Pelo fio, os elétrons vão do ânodo para o cátodo."], ["Quem perde elétrons é o metal que se oxida.", "O metal com o menor E° se oxida.", "Os elétrons saem do ânodo e chegam ao cátodo."], x);
  else põe(2, "Qual placa ganha massa enquanto a pilha funciona?", P.map(N), N(b), [...base, `No cátodo, os íons ${escrito(b, E0[b][1])} viram metal e se depositam na placa.`], ["Em uma placa, o metal vira íon. Na outra, o íon vira metal.", "O íon vira metal onde há redução.", "A redução acontece no par com o maior E°."], x);
  const d = +(Ec - Ea).toFixed(2), L = [...new Set([d, +Math.abs(Ec + Ea).toFixed(2), -d])].sort((p, q) => p - q); põe(3, "Qual é a ddp padrão desta pilha?", L.map(volts), volts(d), [...base, `ddp = E°(cátodo) − E°(ânodo) = ${volts(Ec).replace(" V", "")} − (${volts(Ea).replace(" V", "")}) = ${volts(d)}.`], ["Descubra primeiro quem é o cátodo: é o par com o maior E°.", "ddp = E° do cátodo − E° do ânodo.", "Cuidado com o sinal: tirar um número negativo é o mesmo que somar. Em uma pilha que funciona, a ddp é positiva."], x);
});
/* perguntas de ideia: [vale, no alto da carta, pergunta, alternativas (a certa é a primeira), explicação, três dicas] */
[
  [1, "Aço galvanizado", "Quem se oxida no lugar do ferro?", ["O zinco", "O oxigênio", "A água"], "O zinco cede elétrons com mais facilidade que o ferro e se oxida primeiro. Por isso é chamado de metal de sacrifício.", ["“Galvanizado” quer dizer coberto por outro metal.", "Quem protege precisa perder elétrons com mais facilidade que o ferro.", "O E° do metal que protege é menor que o do ferro (−0,44 V)."]],
  [1, "Qualquer pilha", "Onde acontece a oxidação?", ["No ânodo", "No cátodo", "Na ponte salina"], "Oxidação no ânodo e redução no cátodo: vale para a pilha e para a eletrólise.", ["Há um eletrodo para cada processo.", "No cátodo acontece a redução.", "Ânodo e oxidação começam com vogal; cátodo e redução, com consoante."]],
  [1, "Eletrólise", "O que é preciso para ela acontecer?", ["Uma fonte de energia elétrica", "Uma ponte salina", "Uma fonte de luz"], "A eletrólise é uma reação que não acontece sozinha. A fonte elétrica fornece a energia.", ["Pense no nome: “eletro” e “lise” (quebra).", "É o caminho contrário ao da pilha.", "A pilha fornece energia elétrica. A eletrólise gasta."]],
  [2, "Ponte salina", "Para que ela serve?", ["Equilibrar as cargas das soluções", "Levar elétrons entre as soluções", "Aquecer as soluções"], "Os íons da ponte vão para as soluções e evitam o acúmulo de carga. Os elétrons passam só pelo fio.", ["Dentro da ponte há íons, não um fio.", "No ânodo sobram cátions; no cátodo, eles diminuem.", "Sem ela, o acúmulo de carga faz a pilha parar."]],
  [2, "Pratear uma colher", "Na eletrólise, onde a colher deve ficar?", ["No cátodo, o polo negativo", "No ânodo, o polo positivo", "Fora da solução"], "Os íons Ag⁺ ganham elétrons no cátodo e viram prata sobre a colher.", ["A prata está na solução como íon Ag⁺.", "Para virar metal, o Ag⁺ precisa ganhar um elétron.", "Ganhar elétrons é redução. Em que eletrodo ela acontece?"]],
  [2, "Ferrugem", "Onde um prego de ferro enferruja mais depressa?", ["No ar úmido, com sal", "No ar seco", "Coberto de tinta"], "A corrosão precisa de água e oxigênio. Os íons do sal facilitam a passagem de carga e aceleram o processo.", ["A ferrugem precisa de duas substâncias, além do ferro.", "Pense nas cidades à beira-mar.", "Água, oxigênio e íons juntos aceleram a corrosão."]],
  [3, "Eletrólise da água", "Que gás se forma no cátodo?", ["Hidrogênio", "Oxigênio", "Nitrogênio"], "No cátodo há redução: o NOX do hidrogênio vai de +1 para 0, e se forma H₂. O oxigênio se forma no ânodo.", ["A água só tem dois elementos.", "No cátodo há redução: algum NOX diminui.", "Qual elemento da água pode passar de +1 para 0?"]],
  [3, "Eletrólise do NaCl fundido", "O que se forma no ânodo?", ["Gás cloro", "Sódio metálico", "Gás hidrogênio"], "No ânodo há oxidação: 2 Cl⁻ → Cl₂ + 2 e⁻. O sódio metálico se forma no cátodo.", ["Fundido quer dizer sem água: só há Na⁺ e Cl⁻.", "No ânodo há oxidação: um íon perde elétrons.", "Qual dos dois íons pode perder elétrons?"]]
].forEach(([m, texto, q, A, x, D], k) => { const g = k % 3, B = [...A.slice(g), ...A.slice(0, g)]; põe(m, q, B, A[0], [x], D, { texto, onde: "" }); });

export const EXTRAS = [...Object.entries(TEMAS).flatMap(([t, L]) => L.map((x, i) => doTema(t, x, i))), ...REDOX, ...PILHA];
export const TODAS = new Map([...ORI.CARTAS, ...EXTRAS].map(c => [c.id, c]));
/* as cartas de uma divisão da roda: uma cor do jogo original, ou "tema:valor" */
export const monte = nome => nome.includes(":") ? EXTRAS.filter(c => c.monte === nome) : ORI.CARTAS.filter(c => c.cor === nome);

/* o que a tela mostra, para os dois tipos de carta */
export const perguntaDe = c => c.A ? c.q : (c.onde || c.propria) && c.partes.length > 1 ? `Qual é o NOX ${do_(c.el)} (${c.el})?` : c.onde && c.carga ? "Qual é o NOX do íon?" : ORI.pergunta(c);
export const corpoDe = c => c.A ? c.texto : c.corpo || formulaHTML(c.partes, c.carga, c.partes.length > 1 ? c.alvo : -1);
export const falaCorpo = c => c.A ? c.texto : c.fala ? `Fórmula: ${c.fala}` : `Fórmula: ${formulaFala(c.partes, c.carga)}`;
export const dicasDe = c => c.D || ORI.dicas(c);
export const respostaTxt = (c, v) => c.A ? c.A[v] : sinal(v);
export const textoDe = c => c.texto || c.partes.map(([e, n]) => escrito(e + (n > 1 ? n : ""))).join("") + escrito("", c.carga);
