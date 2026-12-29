/* Roletas do NOX · Onde está o NOX?: vinte e uma situações do dia a dia. A mudança de NOX sai da equação, nunca de uma lista de respostas. Sem DOM. */
import { ler, resolver, nomeDe, sinal } from "./quimica.js";
import { reacaoTxt } from "./extras.js";

/* [id, nome, equação ([reagentes, produtos], cada espécie [coeficiente, fórmula, carga]), o que acontece, aviso] */
export const LUGARES = [
  { id: "casa", nome: "Em casa", cor: "#ff9d4d", coisas: [
    ["fogao", "Chama do fogão", [[[1, "CH4"], [2, "O2"]], [[1, "CO2"], [2, "H2O"]]], "O gás encanado é quase todo metano. No botijão há propano e butano, que queimam de modo parecido."],
    ["palha", "Palha de aço enferrujada", [[[4, "Fe"], [3, "O2"]], [[2, "Fe2O3"]]], "Molhada e exposta ao ar, a palha de aço enferruja em pouco tempo. A equação está simplificada: a ferrugem também tem água na composição."],
    ["prata", "Colher de prata escurecida", [[[4, "Ag"], [2, "H2S"], [1, "O2"]], [[2, "Ag2S"], [2, "H2O"]]], "O ar tem traços de sulfeto de hidrogênio. Com ele, a prata forma uma camada escura de sulfeto de prata."],
    ["bolo", "Fermento do bolo", [[[2, "NaHCO3"]], [[1, "Na2CO3"], [1, "H2O"], [1, "CO2"]]], "No forno, o bicarbonato do fermento químico libera gás carbônico, e a massa cresce."],
    ["pilha", "Pilha do controle remoto", [[[1, "Zn"], [2, "MnO2"]], [[1, "ZnO"], [1, "Mn2O3"]]], "Na pilha alcalina, os elétrons do zinco passam pelo aparelho antes de chegar ao dióxido de manganês."]] },
  { id: "saude", nome: "Saúde e limpeza", cor: "#ffb3c7", coisas: [
    ["oxigenada", "Água oxigenada no machucado", [[[2, "H2O2"]], [[2, "H2O"], [1, "O2"]]], "As bolhas são de oxigênio. Uma enzima do sangue acelera a reação."],
    ["sanitaria", "Água sanitária com ácido", [[[1, "NaClO"], [2, "HCl"]], [[1, "NaCl"], [1, "Cl2"], [1, "H2O"]]], "É por isso que o rótulo proíbe misturar os produtos: forma-se gás cloro.", "Nunca misture água sanitária com ácidos nem com outros produtos de limpeza. O gás cloro é tóxico."],
    ["antiacido", "Antiácido no estômago", [[[1, "NaHCO3"], [1, "HCl"]], [[1, "NaCl"], [1, "H2O"], [1, "CO2"]]], "O bicarbonato neutraliza parte do ácido do estômago e libera gás carbônico."],
    ["respiracao", "Respiração das células", [[[1, "C6H12O6"], [6, "O2"]], [[6, "CO2"], [6, "H2O"]]], "A glicose dos alimentos reage com o oxigênio em muitas etapas e libera energia. A equação mostra só o começo e o fim."]] },
  { id: "cidade", nome: "Na cidade", cor: "#5cc8ff", coisas: [
    ["bateria", "Bateria do carro", [[[1, "Pb"], [1, "PbO2"], [2, "H2SO4"]], [[2, "PbSO4"], [2, "H2O"]]], "Ao dar a partida, a bateria descarrega. Com o motor ligado, a reação volta, e ela se recarrega."],
    ["onibus", "Ônibus a hidrogênio", [[[2, "H2"], [1, "O2"]], [[2, "H2O"]]], "Na célula a combustível, o hidrogênio e o oxigênio produzem eletricidade. Do escapamento sai água."],
    ["portao", "Portão galvanizado", [[[2, "Zn"], [1, "O2"]], [[2, "ZnO"]]], "A camada de zinco reage com o ar e protege o ferro que está embaixo."],
    ["tratada", "Cloro na água tratada", [[[1, "Cl2"], [1, "H2O"]], [[1, "HCl"], [1, "HClO"]]], "O ácido hipocloroso, HClO, mata microrganismos na estação de tratamento."]] },
  { id: "campo", nome: "No campo", cor: "#aede00", coisas: [
    ["folha", "Fotossíntese", [[[6, "CO2"], [6, "H2O"]], [[1, "C6H12O6"], [6, "O2"]]], "Com a energia da luz, a planta faz o caminho contrário ao da respiração. São muitas etapas, e a equação mostra só o começo e o fim."],
    ["brasa", "Carvão em brasa", [[[1, "C"], [1, "O2"]], [[1, "CO2"]]], "O carvão é quase todo carbono. Com pouco ar, forma-se também monóxido de carbono.", "Não acenda carvão em lugar fechado: o monóxido de carbono é tóxico e não tem cheiro."],
    ["raio", "Raio na tempestade", [[[1, "N2"], [1, "O2"]], [[2, "NO"]]], "O calor do raio faz o nitrogênio e o oxigênio do ar reagirem. Parte do nitrogênio chega ao solo com a chuva."],
    ["calcario", "Calcário no solo ácido", [[[1, "CaCO3"], [2, "H", 1]], [[1, "Ca", 2], [1, "CO2"], [1, "H2O"]]], "O calcário consome os íons H⁺ e corrige a acidez do solo."]] },
  { id: "industria", nome: "Na indústria", cor: "#cda6f5", coisas: [
    ["aluminio", "Alumínio da latinha", [[[2, "Al2O3"], [3, "C"]], [[4, "Al"], [3, "CO2"]]], "O alumínio sai por eletrólise do óxido fundido. Reciclar a lata gasta muito menos energia."],
    ["ferro", "Ferro no alto-forno", [[[1, "Fe2O3"], [3, "CO"]], [[2, "Fe"], [3, "CO2"]]], "O minério de ferro perde o oxigênio para o monóxido de carbono e vira metal."],
    ["amonia", "Amônia dos fertilizantes", [[[1, "N2"], [3, "H2"]], [[2, "NH3"]]], "É a reação do processo Haber-Bosch, feita com pressão alta, calor e catalisador."],
    ["cal", "Cal do cimento e da pintura", [[[1, "CaCO3"]], [[1, "CaO"], [1, "CO2"]]], "O calcário aquecido no forno libera gás carbônico e vira cal."]] }
];

/* compara os dois lados: { elementos: [{ e, de: [valores], para: [valores] }], mudas: [{ e, de, para, atomos, n }] } */
export function comparar([a, b]){
  const lado = L => { const m = new Map(); L.forEach(([n, f, q = 0]) => { const nox = resolver(f, q).nox; ler(f).partes.forEach(([e, k]) => { const x = m.get(e) || new Map(), v = nox.get(e); x.set(v, (x.get(v) || 0) + n * k); m.set(e, x); }); }); return m; };
  const A = lado(a), B = lado(b), soma = x => [...x.values()].reduce((s, n) => s + n, 0), carga = L => L.reduce((s, [n, , q = 0]) => s + n * q, 0), eq = reacaoTxt([a, b]);
  if (A.size !== B.size || carga(a) !== carga(b) || [...A].some(([e, x]) => !B.has(e) || soma(x) !== soma(B.get(e)))) throw new Error("sem balanço: " + eq);
  const mudas = [], elementos = [...A].map(([e, x]) => {
    const y = B.get(e), de = new Map(x), para = new Map(y); x.forEach((n, v) => { const c = Math.min(n, y.get(v) || 0); if (c) { de.set(v, n - c); para.set(v, y.get(v) - c); } });
    const D = [...de].filter(([, n]) => n), R = [...para].filter(([, n]) => n); if (D.length > 1 && R.length > 1) throw new Error("mudança ambígua: " + eq);
    if (D.length > 1) D.forEach(([v, n]) => mudas.push({ e, de: v, para: R[0][0], atomos: n, n: Math.abs(R[0][0] - v) * n })); else R.forEach(([v, n]) => mudas.push({ e, de: D[0][0], para: v, atomos: n, n: Math.abs(v - D[0][0]) * n }));
    return { e, de: [...x.keys()], para: [...y.keys()] };
  });
  const el = s => mudas.filter(m => (m.para - m.de) * s > 0).reduce((t, m) => t + m.n, 0); if (el(1) !== el(-1)) throw new Error("elétrons não fecham: " + eq);
  return { elementos, mudas, oxida: mudas.filter(m => m.para > m.de), reduz: mudas.filter(m => m.para < m.de), eletrons: el(1) };
}
const doEl = e => `${e === "Ag" ? "da" : "do"} ${nomeDe(e)}`;
export const COISAS = LUGARES.flatMap(L => L.coisas.map(([id, nome, R, texto, aviso]) => {
  const X = comparar(R), O = X.oxida[0], opcoes = [...X.elementos.map(x => x.e), null];
  const frases = O ? X.mudas.sort((p, q) => (q.para - q.de) - (p.para - p.de)).map(m => `O NOX ${doEl(m.e)} vai de ${sinal(m.de)} para ${sinal(m.para)}: ${m.para > m.de ? "aumentou, então houve oxidação" : "diminuiu, então houve redução"}.`) : ["Nenhum NOX muda. A reação acontece, mas não é uma oxirredução."];
  if (O && X.reduz.some(m => m.e === O.e)) frases.push(X.mudas.filter(m => m.e === O.e).every(m => m.de === O.de) ? "O mesmo elemento se oxida e se reduz. Esse caso se chama desproporcionamento." : "O mesmo elemento está nos dois processos: parte dos átomos se oxida e parte se reduz.");
  return { id, nome, lugar: L.id, cor: L.cor, R, eq: reacaoTxt(R), texto, aviso, X, certa: O ? O.e : null, opcoes, frases };
}));
