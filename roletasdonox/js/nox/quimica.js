/* Roletas do NOX · a química: lê fórmulas e calcula o número de oxidação pelas regras, passo a passo. Sem DOM.
   O resultado sai sempre da soma das cargas, nunca de uma lista de respostas. Quando as regras não bastam, a função avisa e não chuta. */
export const ELEMENTOS = "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U".split(" ");
const NOMES = { H: "hidrogênio", He: "hélio", Li: "lítio", Be: "berílio", B: "boro", C: "carbono", N: "nitrogênio", O: "oxigênio", F: "flúor", Na: "sódio", Mg: "magnésio", Al: "alumínio", Si: "silício", P: "fósforo", S: "enxofre", Cl: "cloro", K: "potássio", Ca: "cálcio", Cr: "cromo", Mn: "manganês", Fe: "ferro", Co: "cobalto", Ni: "níquel", Cu: "cobre", Zn: "zinco", Br: "bromo", Kr: "criptônio", Rb: "rubídio", Sr: "estrôncio", Ag: "prata", Sn: "estanho", I: "iodo", Cs: "césio", Ba: "bário", Au: "ouro", Hg: "mercúrio", Pb: "chumbo", Ti: "titânio", Ne: "neônio", Ar: "argônio" };
export const nomeDe = e => NOMES[e] || e;
const G1 = ["Li", "Na", "K", "Rb", "Cs", "Fr"], G2 = ["Be", "Mg", "Ca", "Sr", "Ba", "Ra"], NAO_METAIS = ["H", "He", "C", "N", "O", "F", "Ne", "Si", "P", "S", "Cl", "Ar", "Ge", "As", "Se", "Br", "Kr", "Sb", "Te", "I", "Xe", "At", "Rn"];
/* maior NOX conhecido (acima dele a conta das regras não descreve a substância, como nos peróxidos do tipo CrO₅) */
const MAX = { H: 1, B: 3, C: 4, N: 5, O: 2, F: 0, Si: 4, P: 5, S: 6, Cl: 7, Sc: 3, Ti: 4, V: 5, Cr: 6, Mn: 7, Fe: 6, Co: 4, Ni: 4, Cu: 3, Ga: 3, Ge: 4, As: 5, Se: 6, Br: 7, Y: 3, Zr: 4, Nb: 5, Mo: 6, Tc: 7, Ru: 8, Rh: 6, Pd: 4, Cd: 2, In: 3, Sn: 4, Sb: 5, Te: 6, I: 7, Xe: 8, W: 6, Re: 7, Os: 8, Ir: 6, Pt: 6, Au: 5, Hg: 2, Tl: 3, Pb: 4, Bi: 5, U: 6 };
const MIN = { C: -4, N: -3, O: -2, Si: -4, P: -3, S: -2, Cl: -1, Se: -2, Br: -1, I: -1, As: -3, B: -5 };
export const CARGA_ION = { SO4: -2, SO3: -2, NO3: -1, NO2: -1, CO3: -2, PO4: -3, ClO: -1, ClO2: -1, ClO3: -1, ClO4: -1, MnO4: -1, CrO4: -2, Cr2O7: -2, OH: -1 };
export const sinal = n => n > 0 ? "+" + texto(n) : n < 0 ? "−" + texto(-n) : "0";
const mdc = (a, b) => b ? mdc(b, a % b) : a;
/* inteiro ou fração (8/3) */
export function texto(n){ if (Number.isInteger(n)) return String(n); for (let d = 2; d < 40; d++) { const x = n * d; if (Math.abs(x - Math.round(x)) < 1e-9) { const m = mdc(Math.round(x), d); return `${Math.round(x) / m}/${d / m}`; } } return n.toFixed(2); }

/* "Fe2(SO4)3" → { partes: [["Fe",2],["S",3],["O",12]], grupos } ; lança erro com frase para o estudante */
export function ler(f){
  f = String(f || "").replace(/\s/g, "").replace(/[₀-₉]/g, c => "₀₁₂₃₄₅₆₇₈₉".indexOf(c)).replace(/[[]/g, "(").replace(/[\]]/g, ")");
  if (!f) throw new Error("Escreva uma fórmula, por exemplo H2SO4.");
  if (f.length > 40) throw new Error("A fórmula é longa demais para esta calculadora.");
  if (/[+\-−⁺⁻^]/.test(f)) throw new Error("Escreva só a fórmula. A carga do íon é escolhida no campo ao lado.");
  const m = new Map(), grupos = []; let i = 0;
  const num = () => { const x = /^\d+/.exec(f.slice(i)); if (!x) return 1; i += x[0].length; if (+x[0] < 1 || +x[0] > 99) throw new Error("Os índices vão de 1 a 99."); return +x[0]; };
  function bloco(dentro){
    const L = [];
    while (i < f.length) {
      if (f[i] === "(") { i++; const ini = i, d = bloco(true), txt = f.slice(ini, i); if (f[i] !== ")") throw new Error("Falta fechar um parêntese."); i++; const n = num(); grupos.push([txt, n]); d.forEach(([e, q]) => L.push([e, q * n])); }
      else if (f[i] === ")") { if (!dentro) throw new Error("Há um parêntese a mais."); if (!L.length) throw new Error("Há um parêntese vazio."); return L; }
      else { const x = /^[A-Z][a-z]?/.exec(f.slice(i)); if (!x) throw new Error("Comece cada elemento com letra maiúscula, como em NaCl ou CO2."); let e = x[0]; if (!ELEMENTOS.includes(e)) throw new Error(`Não conheço o símbolo “${e}”. Confira maiúsculas e minúsculas.`); i += e.length; L.push([e, num()]); }
    } return L;
  }
  bloco(false).forEach(([e, q]) => m.set(e, (m.get(e) || 0) + q)); if (!m.size) throw new Error("Escreva uma fórmula, por exemplo H2SO4.");
  return { partes: [...m], grupos, f };
}
const DESTAQUE = { peroxido: "Aqui o oxigênio vale −1: é um peróxido.", superoxido: "Aqui o oxigênio vale −1/2: é um superóxido.", hidreto: "Aqui o hidrogênio vale −1: é um hidreto, porque está ligado a um metal ou ao boro.", fluoreto: "Aqui o oxigênio tem NOX positivo, porque o flúor é mais eletronegativo que ele." };

/* { nox: Map(elemento → valor), passos: [frases], conta, regras: [[elemento, frase]], nota } */
export function calcular(partes, carga = 0, grupos = [], f = ""){
  const nox = new Map(), regras = [], el = partes.map(p => p[0]), tem = e => el.includes(e), qtd = e => partes.find(p => p[0] === e)[1];
  const poe = (e, v, t) => { if (nox.has(e) || !tem(e)) return; nox.set(e, v); regras.push([e, t]); };
  if (partes.length === 1) {
    const [e, n] = partes[0], v = carga / n; nox.set(e, v);
    const t = carga === 0 ? `Substância simples: ${n > 1 ? "os átomos são iguais e nenhum ganha nem perde elétrons" : "só há átomos do mesmo elemento"}. O NOX é zero.` : n === 1 ? `Íon de um átomo só: o NOX é igual à carga, ${sinal(carga)}.` : `Íon com ${n} átomos iguais: a carga ${sinal(carga)} se divide entre eles. ${sinal(carga)} ÷ ${n} = ${sinal(v)}.`;
    regras.push([e, t]); return { nox, regras, conta: "", passos: [t], nota: Number.isInteger(v) ? "" : "O valor é uma média entre os átomos." };
  }
  const falha = t => { throw new Error(t); };
  if (/^NH4(?!$)/.test(f) || /\(NH4\)/.test(f)) falha("Os sais de amônio têm nitrogênio em dois lugares diferentes. Separe os íons: calcule NH4 com carga +1 e, depois, o ânion.");
  if (f === "FeS2") falha("Na pirita, os enxofres estão ligados dois a dois (S₂²⁻), e as regras simples não bastam. O ferro é +2, e o enxofre, −1.");
  const outros = el.filter(e => e !== "H");
  // sobra um só elemento sem regra: ele sai pela soma. Por isso a ordem das regras importa.
  const ordem = [
    () => poe("F", -1, "Flúor em compostos: −1. É o elemento mais eletronegativo."),
    () => G1.forEach(e => poe(e, 1, `${nomeDe(e)[0].toUpperCase() + nomeDe(e).slice(1)}, do grupo 1: +1.`)),
    () => G2.forEach(e => poe(e, 2, `${nomeDe(e)[0].toUpperCase() + nomeDe(e).slice(1)}, do grupo 2: +2.`)),
    () => poe("Al", 3, "Alumínio em compostos: +3."), () => poe("Zn", 2, "Zinco em compostos: +2."), () => poe("Ag", 1, "Prata em compostos: quase sempre +1."),
    () => { if (tem("H")) outros.every(e => !NAO_METAIS.includes(e)) ? poe("H", -1, "Hidrogênio ligado a metal ou a boro (hidreto): −1.") : poe("H", 1, "Hidrogênio ligado a ametais: +1."); },
    () => poe("O", -2, "Oxigênio, na maioria dos compostos: −2."),
    () => ["Cl", "Br", "I"].forEach(e => { if (el.filter(x => !nox.has(x)).length > 1) poe(e, -1, `${nomeDe(e)[0].toUpperCase() + nomeDe(e).slice(1)} sem oxigênio nem halogênio mais eletronegativo: −1.`); }),
    () => { if (!tem("O")) poe("S", -2, "Enxofre ligado a um elemento menos eletronegativo: −2."); }
  ];
  const falta = () => el.filter(e => !nox.has(e));
  for (const r of ordem) { if (falta().length <= 1) break;
    const antes = new Map(nox), nr = regras.length; r(); if (!falta().length && el.length) { // a regra resolveu mais do que podia: a última incógnita sai pela soma
      const novo = [...nox.keys()].filter(e => !antes.has(e)).pop(); nox.delete(novo); regras.splice(regras.findIndex(x => x[0] === novo), 1); if (regras.length < nr) falha("As regras simples não bastam para esta fórmula."); } }
  let porIon = null;
  if (falta().length === 2) { // metal + íon conhecido, como em CuSO4 e Fe(NO3)3
    const g = grupos.length === 1 ? grupos[0] : (x => x ? [x[2], 1] : null)(/^([A-Z][a-z]?\d*)((?:SO|NO|CO|PO|Cl|Mn|Cr)[A-Za-z0-9]*)$/.exec(f)), ion = g && CARGA_ION[g[0]], metal = falta().find(e => !NAO_METAIS.includes(e) && !(g && ler(g[0]).partes.some(p => p[0] === e)));
    if (ion && metal && carga === 0) { const v = -ion * g[1] / qtd(metal); if (el.every(e => e === metal || ler(g[0]).partes.some(p => p[0] === e))) { porIon = [metal, v]; poe(metal, v, `O íon ${g[0].replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d])} tem carga ${sinal(ion)}${g[1] > 1 ? ` e aparece ${g[1]} vezes` : ""}: o ${nomeDe(metal)} fica com ${sinal(v)}.`); } }
  }
  const x = falta(); if (x.length !== 1) falha("Esta fórmula tem mais de um elemento sem regra fixa. Só com as regras não dá para ter certeza da resposta.");
  const e = x[0], n = qtd(e), soma = partes.reduce((s, [k, q]) => s + (k === e ? 0 : nox.get(k) * q), 0), v = (carga - soma) / n;
  if ((MAX[e] !== undefined && v > MAX[e] + 1e-9) || (v < (MIN[e] ?? 0) - 1e-9 && !(e === "H" && v >= -1))) falha(`A conta daria ${sinal(v)} para o ${nomeDe(e)}, um valor que ele não tem. Confira a fórmula e a carga: pode ser um peróxido, ou falta um átomo.`);
  nox.set(e, v);
  const termo = ([k, q]) => k === e ? (n > 1 ? `${n}·x` : "x") : `${q > 1 ? q + "·" : ""}(${sinal(nox.get(k))})`;
  const conta = `${partes.map(termo).join(" + ")} = ${sinal(carga)}`, resto = `${n > 1 ? n + "·x" : "x"} = ${sinal(carga - soma)}`;
  const passos = [...regras.map(r => r[1]), `A soma dos NOX é igual ${carga ? "à carga do íon, " + sinal(carga) : "a zero, porque a substância é neutra"}.`, `Montamos a conta: ${conta}.`, `${resto}${n > 1 ? `, então x = ${sinal(v)}` : ""}. O NOX do ${nomeDe(e)} é ${sinal(v)}.`];
  let nota = ""; if (e === "O") nota = v === -1 ? DESTAQUE.peroxido : v === -0.5 ? DESTAQUE.superoxido : v > 0 ? DESTAQUE.fluoreto : ""; if (nox.get("H") === -1) nota = DESTAQUE.hidreto;
  if (!Number.isInteger(v) && v !== -0.5) nota = `O valor é uma média: na substância há átomos de ${nomeDe(e)} com NOX diferentes.`;
  if (el.includes("C") && n > 1 && !nota) nota = "Com mais de um carbono, este valor é a média entre eles.";
  return { nox, regras, conta, passos, nota, incognita: e, porIon };
}
/* resolve a partir do texto digitado */
export function resolver(f, carga = 0){ const L = ler(f); return { ...L, carga, ...calcular(L.partes, carga, L.grupos, L.f) }; }

const cargaTxt = c => c ? (Math.abs(c) > 1 ? Math.abs(c) : "") + (c > 0 ? "+" : "−") : "";
/* fórmula em HTML; alvo = índice da parte destacada (−1: nenhuma) */
export const formulaHTML = (partes, carga = 0, alvo = -1) => partes.map(([e, n], i) => { const t = `${e}${n > 1 ? `<sub>${n}</sub>` : ""}`; return i === alvo ? `<mark>${t}</mark>` : t; }).join("") + (carga ? `<sup>${cargaTxt(carga)}</sup>` : "");
/* fórmula para o leitor de tela */
export const formulaFala = (partes, carga = 0) => partes.map(([e, n]) => e + (n > 1 ? " " + n : "")).join(" ") + (carga ? `, carga ${Math.abs(carga)} ${carga > 0 ? "positiva" : "negativa"}` : "");
export const textoHTML = f => String(f).replace(/\d+/g, d => `<sub>${d}</sub>`);
/* a conta encenada: [{ tipo, t: frase, el: elemento que ganha o NOX neste passo }], a partir do resultado de resolver() */
export function roteiro(r){
  if (r.partes.length === 1) return [{ tipo: "unico", t: r.passos[0], el: r.partes[0][0] }];
  const n = r.regras.length, e = r.incognita, alvo = sinal(r.carga), tot = r.partes.filter(p => p[0] !== e).map(([k, q]) => Math.round(q * r.nox.get(k))), soma = tot.reduce((a, b) => a + b, 0);
  return [...r.regras.map(([el, t]) => ({ tipo: "regra", t, el })), { tipo: "soma", t: r.passos[n] }, { tipo: "conta", t: r.passos[n + 1] },
    { tipo: "falta", t: tot.length > 1 ? `Os valores conhecidos: ${tot.map(sinal).join(" e ")}. Juntos, dão ${sinal(soma)}. Para chegar a ${alvo}, falta ${sinal(r.carga - soma)}.` : `O valor conhecido é ${sinal(soma)}. Para chegar a ${alvo}, falta ${sinal(r.carga - soma)}.` },
    { tipo: "resultado", t: r.passos[n + 2], el: e }, { tipo: "confere", t: `Conferindo: ${r.partes.map(([k, q]) => `(${sinal(Math.round(q * r.nox.get(k)))})`).join(" + ")} = ${alvo}. A conta fechou.` }];
}
