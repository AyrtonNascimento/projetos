/* DOMINOX Digital · as 28 peças do jogo físico, na ordem das duas pranchas (da esquerda para a direita, de cima para baixo).
   Cada metade é um número ou uma espécie. O NOX nunca é digitado aqui: sai da conta (roletasdonox/js/nox/quimica.js). Sem DOM. */
import { resolver, nomeDe, sinal, formulaFala, formulaHTML } from "../../roletasdonox/js/nox/quimica.js";
export { nomeDe, sinal };
/* [fórmula, carga, posição do elemento destacado, nome, nível, tipo, onde aparece, carga como está impressa] */
const E = {
  CO2: ["CO2", 0, 0, "dióxido de carbono", 2, "óxido", "É o gás dos refrigerantes e sai na nossa respiração."],
  Cr2O7: ["Cr2O7", -2, 0, "íon dicromato", 3, "íon poliatômico", "Os dicromatos são oxidantes fortes usados em laboratório. São tóxicos.", ""],
  OF2: ["OF2", 0, 0, "difluoreto de oxigênio", 4, "exceção", "Gás muito reativo, restrito a laboratórios."],
  Na4P2O7: ["Na4P2O7", 0, 1, "pirofosfato de sódio", 3, "sal", "Aparece em pastas de dente contra o tártaro."],
  KCl: ["KCl", 0, 1, "cloreto de potássio", 2, "sal", "É fertilizante e entra no sal com menos sódio."],
  Al2O3: ["Al2O3", 0, 0, "óxido de alumínio", 2, "óxido", "Obtido da bauxita, é a matéria-prima do alumínio."],
  MnO4: ["MnO4", -1, 0, "íon permanganato", 3, "íon poliatômico", "Dá a cor violeta das soluções de permanganato de potássio.", "−"],
  CrO3: ["CrO3", 0, 0, "óxido de cromo(VI)", 2, "óxido", "Usado na indústria para cromar peças. É tóxico."],
  H2SO4: ["H2SO4", 0, 1, "ácido sulfúrico", 3, "ácido", "É o ácido das baterias de carro e serve para fabricar fertilizantes."],
  Mn: ["Mn", 0, 0, "manganês metálico", 1, "substância simples", "Entra na composição do aço."],
  H2: ["H2", 0, 0, "gás hidrogênio", 1, "substância simples", "É combustível: ao queimar, forma água."],
  B4O7: ["B4O7", -2, 0, "íon tetraborato", 3, "íon poliatômico", "Está no bórax, usado em limpeza e em vidros.", "−2"],
  COCl2: ["COCl2", 0, 0, "fosgênio (cloreto de carbonila)", 3, "composto molecular", "Gás muito tóxico, usado na indústria de plásticos."],
  H4P2O5: ["H4P2O5", 0, 1, "ácido pirofosforoso", 3, "ácido", "Ácido de laboratório, parente do ácido fosforoso."],
  KAlSi3O8: ["KAlSi3O8", 0, 2, "feldspato potássico", 3, "sal", "Mineral comum no granito e usado em porcelanas."],
  O2: ["O2", 0, 0, "gás oxigênio", 1, "substância simples", "É cerca de um quinto do ar que respiramos."],
  N: ["N", -3, 0, "íon nitreto", 1, "íon de um átomo", "Existe em sólidos iônicos, como o nitreto de lítio.", "3−"],
  MgBr2: ["MgBr2", 0, 1, "brometo de magnésio", 2, "sal", "Está entre os sais dissolvidos na água do mar."],
  NaCl: ["NaCl", 0, 0, "cloreto de sódio", 2, "sal", "É o sal de cozinha."],
  Pb: ["Pb", 4, 0, "íon chumbo(IV)", 1, "íon de um átomo", "O chumbo +4 aparece no PbO₂ das baterias de carro.", "+4"],
  NaH: ["NaH", 0, 1, "hidreto de sódio", 4, "exceção", "Reagente de laboratório que reage violentamente com água."],
  H2O: ["H2O", 0, 1, "água", 2, "composto molecular", "Cobre a maior parte da superfície da Terra."],
  CaS: ["CaS", 0, 1, "sulfeto de cálcio", 2, "sal", "Usado em materiais que brilham no escuro."],
  Fe2O3: ["Fe2O3", 0, 0, "óxido de ferro(III)", 2, "óxido", "É a hematita, minério de ferro, e dá a cor da ferrugem."],
  ZnO2: ["ZnO2", 0, 0, "peróxido de zinco", 4, "exceção", "Já foi usado em pomadas antissépticas."],
  O2F2: ["O2F2", 0, 1, "difluoreto de dioxigênio", 4, "exceção", "Oxidante extremo, estudado só em laboratório e a frio."],
  CO: ["CO", 0, 0, "monóxido de carbono", 2, "óxido", "Gás tóxico da queima incompleta de combustíveis."],
  H2O2: ["H2O2", 0, 1, "peróxido de hidrogênio", 4, "exceção", "É a água oxigenada."]
};
const TXT = [[3, 4], [2, "CO2"], ["Cr2O7", -2], [-1, "OF2"], [6, "Na4P2O7"], [6, "KCl"], ["Al2O3", -1], [-2, "MnO4"], [4, "CrO3"], [5, "H2SO4"], ["Mn", "H2"], [4, "B4O7"], [-1, "COCl2"], ["H4P2O5", "KAlSi3O8"],
  [2, 2], ["O2", -1], ["N", 7], ["MgBr2", 1], ["NaCl", 4], ["Pb", -3], [6, "NaH"], ["H2O", 0], ["CaS", 0], [-1, 3], ["Fe2O3", 0], ["ZnO2", "O2F2"], [4, "CO"], ["H2O2", 3]];
export const PECAS = TXT.map((m, i) => ({ n: i + 1, m }));
export const peca = n => PECAS[n - 1];
const MAI = s => s[0].toUpperCase() + s.slice(1);

/* por que cada elemento conhecido vale o que vale, quando a conta parte dele */
function motivo(e, v, r){
  if (e === "Cl" && r.partes[0][0] === "C") return "Cloro ligado ao carbono: −1, porque é mais eletronegativo.";
  const x = r.regras.find(y => y[0] === e); if (x) return x[1];
  if (e === "O" && v === -2) return "Oxigênio, na maioria dos compostos: −2."; if (e === "O" && v === -1) return "Oxigênio em peróxidos: −1.";
  if (["Cl", "Br"].includes(e)) return `${MAI(nomeDe(e))} ligado a metal: −1.`; return `${MAI(nomeDe(e))}: ${sinal(v)}.`;
}
/* casos em que o elemento destacado tem regra fixa e é ele que revela o outro */
const FIXO = { ZnO2: ["Zinco em compostos: +2, sempre.", "Conferindo: (+2) + 2·x = 0, e o oxigênio fica com −1. É um peróxido, por isso ele não vale −2."], O2F2: ["Flúor em compostos: −1, sempre. É o elemento mais eletronegativo.", "Conferindo: 2·x + 2·(−1) = 0, e aqui é o oxigênio que fica com +1."] };
const REGRA = { "substância simples": "simples", "íon de um átomo": "ion1" };
const EXC = { OF2: "fluor", O2F2: "fluor", NaH: "hidreto", H2O2: "peroxido", ZnO2: "peroxido" };
export const ESPECIES = Object.fromEntries(Object.entries(E).map(([k, [f, carga, alvo, nome, nivel, tipo, uso, impressa]]) => {
  const r = resolver(f, carga), el = r.partes[alvo][0], q = r.partes[alvo][1], nox = r.nox.get(el), outros = r.partes.filter((_, i) => i !== alvo), unico = !outros.length;
  const termo = ([e, n]) => e === el ? (n > 1 ? `${n}·x` : "x") : `${n > 1 ? n + "·" : ""}(${sinal(r.nox.get(e))})`;
  const conta = unico ? "" : `${r.partes.map(termo).join(" + ")} = ${sinal(carga)}`, resto = carga - outros.reduce((s, [e, n]) => s + n * r.nox.get(e), 0);
  const regras = unico ? [r.passos[0]] : FIXO[k] ? [FIXO[k][0]] : outros.map(([e]) => motivo(e, r.nox.get(e), r));
  const passos = unico ? r.passos : FIXO[k] ? FIXO[k] : [...regras, `A soma é igual ${carga ? `à carga do íon: ${sinal(carga)}` : "a zero, porque a espécie é neutra"}.`, `Conta: ${conta}.`, `${q > 1 ? q + "·" : ""}x = ${sinal(resto)}${q > 1 ? `, então x = ${sinal(nox)}` : ""}.`];
  return [k, { k, f, carga, alvo, el, q, nox, nome, nivel, tipo, uso, impressa, partes: r.partes, outros: outros.map(([e, n]) => [e, n, r.nox.get(e)]), unico, conta, regras, passos, fixo: !!FIXO[k], exc: EXC[k] || null, regra: EXC[k] || REGRA[tipo] || (carga ? "ionpoli" : "soma"),
    nota: k === "OF2" ? "O flúor é mais eletronegativo que o oxigênio. Por isso, aqui o oxigênio é positivo." : k === "NaH" ? "Ligado a um metal, o hidrogênio vale −1. É um hidreto." : k === "H2O2" ? "Nos peróxidos, o oxigênio vale −1." : "" }];
}));
export const ehNum = m => typeof m === "number";
/* valor de uma metade: { p: número da peça, l: 0 ou 1 } */
export const metade = h => peca(h.p).m[h.l], valor = h => { const m = metade(h); return ehNum(m) ? m : ESPECIES[m].nox; };
export const noxDe = m => ehNum(m) ? m : ESPECIES[m].nox;
/* conj: "original" (como está impresso) ou "revisado" */
export const cargaTexto = (k, conj) => { const s = ESPECIES[k]; if (conj === "original" && s.impressa !== undefined) return s.impressa; const c = s.carga; return c ? (Math.abs(c) > 1 ? Math.abs(c) : "") + (c > 0 ? "+" : "−") : ""; };
export const html = k => { const s = ESPECIES[k]; return formulaHTML(s.partes, s.carga, s.unico ? -1 : s.alvo); };
export const htmlSimples = k => formulaHTML(ESPECIES[k].partes, ESPECIES[k].carga);
const SIN = v => v > 0 ? `mais ${v}` : v < 0 ? `menos ${-v}` : "zero";
/* descrição para o leitor de tela; não diz a resposta */
export const fala = (m, conj) => { if (ehNum(m)) return `número ${SIN(m)}`; const s = ESPECIES[m]; return conj === "original" && m === "Cr2O7" ? "Cr 2 O 7, sem carga impressa, cromo destacado" : `${s.nome}, ${formulaFala(s.partes, s.carga)}${s.unico ? "" : `, ${nomeDe(s.el)} destacado`}`; };
export const falaPeca = (p, conj) => `Peça ${p.n}. Um lado: ${fala(p.m[0], conj)}. Outro lado: ${fala(p.m[1], conj)}.`;
export const pergunta = k => { const s = ESPECIES[k]; return s.unico ? (s.carga ? "Qual é o NOX deste íon?" : `Qual é o NOX do ${nomeDe(s.el)} nesta substância?`) : `Qual é o NOX do ${nomeDe(s.el)} (${s.el})?`; };

/* quatro dicas: regra, valores conhecidos, equação, resolução */
export function dicas(k){
  const s = ESPECIES[k];
  if (s.unico) return s.carga ? ["Procure o número no canto de cima da fórmula.", "É a carga do íon, que tem um átomo só.", "No íon de um átomo só, o NOX é igual à carga.", s.passos[0]] : ["Quantos elementos diferentes há na fórmula?", "Há um elemento só e nenhuma carga: é uma substância simples.", "Átomos iguais atraem os elétrons por igual: ninguém ganha nem perde.", s.passos[0]];
  if (s.fixo) return [`O ${nomeDe(s.el)} tem regra própria e não depende da conta.`, k === "ZnO2" ? "O zinco vale o mesmo em todos os compostos dele. Não comece pelo oxigênio: aqui ele não vale −2." : "O flúor vale o mesmo em todos os compostos dele, porque ninguém atrai mais os elétrons.", s.passos[0], s.passos[1]];
  return [`Primeiro, os elementos com regra: ${s.outros.map(o => nomeDe(o[0])).join(" e ")}.${s.nota ? " Atenção: esta espécie é uma exceção." : ""}`, s.regras.join(" "), `A soma é igual a ${s.carga ? `${sinal(s.carga)}, a carga do íon` : "zero"}. Monte: ${s.conta}.`, s.passos.at(-1)];
}
/* o que uma resposta errada costuma querer dizer */
export function diagnostico(k, v){
  const s = ESPECIES[k];
  if (s.unico) return s.carga ? (v === -s.carga ? "O número está certo, mas confira o sinal da carga." : "Olhe a carga escrita no alto, à direita: no íon de um átomo só, ela é o NOX.") : "Há um elemento só e nenhuma carga. O índice conta átomos, e não o NOX.";
  if (k === "H2O2" && v === -2 || k === "OF2" && v === -2) return `−2 é a regra geral do oxigênio, mas ${k === "OF2" ? "aqui ele está ligado ao flúor" : "aqui há uma ligação entre dois oxigênios (peróxido)"}. Refaça pela soma.`;
  if (k === "NaH" && v === 1) return "+1 vale para o hidrogênio ligado a ametais. Aqui ele está ligado a um metal.";
  if (k === "ZnO2" && v === 4) return "Você usou −2 para o oxigênio, mas isto é um peróxido. Comece pelo zinco, que tem regra própria.";
  if (s.q > 1 && v === s.nox * s.q) return `Esse é o total dos ${s.q} átomos de ${nomeDe(s.el)}. O NOX é o de cada um: divida por ${s.q}.`;
  if (v === -s.nox) return "O número está certo, mas o sinal está trocado.";
  if (s.carga && v === s.nox - s.carga / s.q) return `Você igualou a soma a zero. Esta espécie é um íon: a soma é ${sinal(s.carga)}.`;
  const semIndice = s.carga - s.outros.reduce((a, o) => a + o[2], 0); if (v === semIndice && v !== s.nox) return "Parece que os índices ficaram de fora. Multiplique cada NOX pela quantidade de átomos.";
  return `Confira a conta: ${s.fixo ? `o ${nomeDe(s.el)} tem regra própria` : `some ${s.outros.map(o => `${o[1] > 1 ? o[1] + " × " : ""}${o[0]}`).join(" e ")} e veja o que falta para ${sinal(s.carga)}`}.`;
}
/* explicação de um encaixe entre duas metades */
export const porque = m => ehNum(m) ? `<b>${sinal(m)}</b>` : `${html(m)}: ${nomeDe(ESPECIES[m].el)} <b>${sinal(ESPECIES[m].nox)}</b>`;
