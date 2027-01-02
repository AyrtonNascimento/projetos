/* Ludo das Ligações Químicas · gera o banco de questões (js/conteudo/questoes.js).
   Questões de dados: saem dos elementos do LabLigações (distribuição, eletronegatividade de Pauling, íons)
   e das 39 moléculas do GeoMol (geometria VSEPR, ângulos medidos, polaridade, ligações).
   Questões autorais: scripts/questoes-autorais.mjs.
   O sorteio de distratores usa a própria id como semente: rodar de novo dá o mesmo banco.
   Uso: node scripts/gerar-questoes.mjs */
import { readFileSync, writeFileSync } from "node:fs";
import { ELEMENTOS, el, textoSub, distribuicao, CAMADAS } from "../js/conteudo/elementos.js";
import { AUTORAIS } from "./questoes-autorais.mjs";

const raiz = new URL("../", import.meta.url);
const bruto = JSON.parse(readFileSync(new URL("../geometriamolecular/dados/moleculas.json", raiz), "utf8"));
const MOLS = Array.isArray(bruto) ? bruto : (bruto.moleculas || Object.values(bruto));
const Q = [], ids = new Set();

/* sorteio com semente (mulberry32 sobre o hash da id) */
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const sorteio = id => { let a = hash(id); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const mistura = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* 3 distratores diferentes da certa e entre si */
const tres = (certa, pool, r, n = 3) => mistura([...new Set(pool.map(String))].filter(x => x !== String(certa)), r).slice(0, n);

const SUB = n => n === 1 ? "" : String(n).split("").map(d => "₀₁₂₃₄₅₆₇₈₉"[+d]).join("");
const SUP = n => String(n).split("").map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).join("");
const carga = q => (Math.abs(q) === 1 ? "" : SUP(Math.abs(q))) + (q > 0 ? "⁺" : "⁻");
const num = x => String(x).replace(".", ",");
const nome = s => el(s).nome, desc = s => `${nome(s).toLowerCase()} (${s}, Z = ${el(s).z})`;

function add(q){
  if (ids.has(q.id)) throw new Error("id repetida: " + q.id);
  if (q.f === "me") { if (q.a.length < 2 || new Set(q.a).size !== q.a.length) throw new Error("alternativas ruins: " + q.id + " " + q.a); }
  ids.add(q.id); Q.push(q);
}
const me = (id, t, n, k, p, certa, pool, e, extra = {}) => { const r = sorteio(id); add({ id, t, n, f: "me", k, p, a: [String(certa), ...tres(certa, pool, r, extra.nd || 3)], e, o: "d", ...(extra.m ? { m: extra.m } : {}) }); };
const vf = (id, t, n, k, p, v, e, extra = {}) => add({ id, t, n, f: "vf", k, p, v, e, o: "d", ...(extra.m ? { m: extra.m } : {}) });

/* ================= elementos ================= */
const REP = ["H", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca", "Ga", "Ge", "As", "Se", "Br", "Rb", "Sr", "In", "Sn", "Sb", "Te", "I"];
const valencia = s => { const e = el(s); return e.cam[e.cam.length - 1]; };

/* 1. elétrons de valência */
for (const s of REP) {
  const e = el(s), v = valencia(s), cam = CAMADAS[e.cam.length - 1];
  me(`val-${s}`, "valencia", s === "H" || e.z <= 18 ? 1 : 2, "conceito", `Quantos elétrons o átomo de ${desc(s)} tem na camada de valência?`, v, [1, 2, 3, 4, 5, 6, 7, 8],
    `Distribuição: ${textoSub(e.sub)}. A camada de valência é a ${cam} (a mais externa), com ${v} ${v === 1 ? "elétron" : "elétrons"}.`);
}

/* 2. íon mais comum */
const IONS = { Li: 1, Na: 1, K: 1, Rb: 1, Mg: 2, Ca: 2, Sr: 2, Al: 3, Ga: 3, N: -3, P: -3, O: -2, S: -2, Se: -2, F: -1, Cl: -1, Br: -1, I: -1 };
for (const [s, q] of Object.entries(IONS)) {
  const v = valencia(s), certa = s + carga(q);
  const pool = [1, 2, 3, -1, -2, -3].filter(x => x !== q).map(x => s + carga(x));
  me(`ion-${s}`, "ions", Math.abs(q) === 1 || [1, 2].includes(el(s).grupo) ? 1 : 2, "formacao-ions", `Que íon o ${desc(s)} costuma formar?`, certa, pool,
    q > 0 ? `O ${nome(s).toLowerCase()} tem ${v} ${v === 1 ? "elétron" : "elétrons"} de valência e os perde com facilidade (é metal): fica com ${q} ${q === 1 ? "próton" : "prótons"} a mais que elétrons, ${certa}.`
          : `O ${nome(s).toLowerCase()} tem ${v} elétrons de valência e ganha ${-q} para completar o octeto (é ametal): fica com carga ${-q}−, ${certa}.`);
}

/* 3. distribuição eletrônica (diagrama de Pauling) */
const DIST = { B: 2, C: 2, N: 2, O: 2, F: 2, Na: 2, Mg: 2, Al: 2, Si: 2, P: 2, S: 2, Cl: 2, K: 3, Ca: 3, Sc: 3, Ti: 3, Fe: 3, Zn: 3, Ga: 3, Br: 3, Cr: 4, Cu: 4 };
for (const [s, n] of Object.entries(DIST)) {
  const e = el(s), certa = textoSub(e.sub), pool = [e.z - 1, e.z + 1, e.z + 2, e.z - 2].map(z => textoSub(distribuicao(z)));
  /* Cr e Cu: o distrator principal é a distribuição “regular”, sem a exceção */
  if (s === "Cr") pool.unshift("1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d⁴");
  if (s === "Cu") pool.unshift("1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d⁹");
  const r = sorteio(`dist-${s}`), d = n === 4 ? [pool[0], ...tres(certa, pool.slice(1), r, 2)] : tres(certa, pool, r);
  add({ id: `dist-${s}`, t: "valencia", n, f: "me", k: "distribuicao", p: `Qual é a distribuição eletrônica do ${desc(s)} no estado fundamental?`, a: [certa, ...d], o: "d",
    e: n === 4 ? `O ${nome(s).toLowerCase()} é uma exceção medida: um elétron do 4s vai para o 3d, que fica ${s === "Cr" ? "semicheio (3d⁵)" : "completo (3d¹⁰)"}. Distribuição: ${certa}.`
               : `Pelo diagrama de Pauling, os subníveis se enchem na ordem 1s 2s 2p 3s 3p 4s 3d 4p: ${certa} (${e.z} elétrons).` });
}

/* 4. classificação do elemento */
const TIPO_NOME = { metal: "Metal", ametal: "Ametal", nobre: "Gás nobre", semi: "Semimetal (comportamento intermediário)" };
for (const s of ["Na", "K", "Mg", "Ca", "Al", "Fe", "Cu", "Zn", "Ag", "Sn", "C", "N", "O", "F", "S", "Cl", "P", "I", "Ne", "Ar", "He", "Si", "B", "Ge"]) {
  const e = el(s), t = e.tipo;
  me(`tipo-${s}`, "propriedades", 1, "classificacao", `Como se classifica o elemento ${desc(s)}?`, TIPO_NOME[t], Object.values(TIPO_NOME),
    t === "metal" ? `É um metal: tem poucos elétrons de valência, que perde com facilidade, e conduz corrente.` : t === "ametal" ? `É um ametal: tende a ganhar ou compartilhar elétrons; eletronegatividade ${num(e.en)}.` :
    t === "nobre" ? `É um gás nobre (grupo 18): camada de valência completa, quase não forma ligações.` : `Tem comportamento intermediário entre metal e ametal (muitos livros o chamam de semimetal).`);
}

/* 5. tipo de ligação entre dois elementos */
const PARES = [["Na", "Cl"], ["K", "Br"], ["Li", "F"], ["Mg", "O"], ["Ca", "Cl"], ["Na", "O"], ["K", "S"], ["Ca", "F"], ["Mg", "S"], ["Li", "O"], ["Sr", "Cl"], ["Rb", "I"], ["Na", "I"], ["K", "F"], ["Ca", "O"],
  ["H", "Cl"], ["C", "O"], ["N", "H"], ["S", "O"], ["C", "Cl"], ["P", "Cl"], ["H", "O"], ["C", "S"], ["N", "O"], ["H", "F"], ["Br", "Cl"], ["C", "H"], ["P", "H"], ["S", "Cl"], ["Cl", "Cl"], ["O", "O"], ["N", "N"], ["I", "I"],
  ["Cu", "Zn"], ["Cu", "Sn"], ["Fe", "Ni"], ["Na", "Na"], ["Al", "Al"], ["Cu", "Cu"], ["Fe", "Fe"], ["Mg", "Al"]];
for (const [A, B] of PARES) {
  const a = el(A), b = el(B), mA = a.tipo === "metal", mB = b.tipo === "metal";
  const tipo = mA && mB ? "Metálica" : mA || mB ? "Iônica" : "Covalente", dEN = a.en && b.en ? Math.abs(a.en - b.en) : null;
  const par = A === B ? `entre átomos de ${nome(A).toLowerCase()} (${A})` : `entre ${nome(A).toLowerCase()} (${A}) e ${nome(B).toLowerCase()} (${B})`;
  me(`tlig-${A}-${B}`, tipo === "Iônica" ? "ionica" : tipo === "Metálica" ? "metalica" : "covalente", 1, "identificar-ligacao", `Que tipo de ligação se forma ${par}?`, tipo, ["Iônica", "Covalente", "Metálica"],
    tipo === "Metálica" ? `Metal com metal: os elétrons de valência ficam livres num mar comum entre os cátions${A !== B ? " (é uma liga)" : ""}.` :
    tipo === "Iônica" ? `Metal com ametal: o metal cede elétrons e vira cátion; o ametal recebe e vira ânion (diferença de eletronegatividade ${num(dEN.toFixed(2))}).` :
    `Ametal com ametal: os átomos compartilham pares de elétrons${A === B ? ", e a ligação é apolar" : ` (diferença de eletronegatividade ${num(dEN.toFixed(2))})`}.`, { nd: 2 });
}

/* 6. fórmula do composto iônico */
const CAT = { Li: 1, Na: 1, K: 1, Mg: 2, Ca: 2, Al: 3 }, ANI = { F: -1, Cl: -1, Br: -1, O: -2, S: -2, N: -3 };
const ANOME = { F: "fluoreto", Cl: "cloreto", Br: "brometo", O: "óxido", S: "sulfeto", N: "nitreto" };
const mdc = (a, b) => b ? mdc(b, a % b) : a, form = (c, i, a, j) => `${c}${SUB(i)}${a}${SUB(j)}`;
for (const [c, qc] of Object.entries(CAT)) for (const [a, qa] of Object.entries(ANI)) {
  if (c === "K" && a === "N") continue;                              // K₃N: instável, pouco citado
  const g = mdc(qc, -qa), i = -qa / g, j = qc / g, certa = form(c, i, a, j), nomeC = `${ANOME[a]} de ${nome(c).toLowerCase()}`;
  const pool = [form(c, j, a, i), form(c, 1, a, 1), form(c, -qa, a, qc), form(c, i + 1, a, j), form(c, i, a, j + 1)];
  me(`form-${c}-${a}`, "ionica", qc === 1 && qa === -1 ? 2 : Math.abs(qc) === 3 || qa === -3 ? 3 : 2, "formula", `Qual é a fórmula do composto iônico formado por ${nome(c).toLowerCase()} (${c}) e ${nome(a).toLowerCase()} (${a})?`, certa, pool,
    `O ${nome(c).toLowerCase()} forma ${c}${carga(qc)} e o ${nome(a).toLowerCase()} forma ${a}${carga(qa)}. A carga total tem de ser zero: ${i} × (${qc > 0 ? "+" : ""}${qc}) + ${j} × (${qa}) = 0. Fórmula ${certa} (${nomeC}).`);
}

/* 7. o mais eletronegativo de quatro */
const COM_EN = REP.filter(s => el(s).en);
for (let k = 0; k < 20; k++) {
  const id = `en-${k + 1}`, r = sorteio(id); let g;
  for (let t = 0; t < 200; t++) { g = mistura(COM_EN, r).slice(0, 4); const v = g.map(s => el(s).en).sort((x, y) => y - x); if (v[0] - v[1] >= 0.2) break; }
  const top = g.slice().sort((x, y) => el(y).en - el(x).en)[0];
  add({ id, t: "polaridade", n: 2, f: "me", k: "conceito", p: `Qual destes elementos é o mais eletronegativo: ${g.map(s => `${nome(s)} (${s})`).join(", ")}?`, a: [`${nome(top)} (${top})`, ...g.filter(s => s !== top).map(s => `${nome(s)} (${s})`)], o: "d",
    e: `Na escala de Pauling: ${g.slice().sort((x, y) => el(y).en - el(x).en).map(s => `${s} ${num(el(s).en)}`).join(" > ")}. A eletronegatividade cresce para a direita e para cima na tabela (gases nobres à parte).` });
}

/* 8. a ligação mais polar */
const LIGS = [["H", "F"], ["H", "Cl"], ["H", "Br"], ["H", "I"], ["C", "H"], ["O", "H"], ["N", "H"], ["C", "O"], ["C", "Cl"], ["C", "F"], ["S", "H"], ["P", "H"], ["Si", "O"], ["B", "F"], ["C", "N"], ["N", "O"], ["S", "O"], ["C", "Br"]];
const dEN = ([a, b]) => Math.abs(el(a).en - el(b).en), txt = ([a, b]) => `${a}–${b}`;
for (let k = 0; k < 16; k++) {
  const id = `lpol-${k + 1}`, r = sorteio(id); let g;
  for (let t = 0; t < 300; t++) { g = mistura(LIGS, r).slice(0, 4); const v = g.map(dEN).sort((x, y) => y - x); if (v[0] - v[1] >= 0.15 && new Set(g.map(txt)).size === 4) break; }
  const ord = g.slice().sort((x, y) => dEN(y) - dEN(x));
  add({ id, t: "polaridade", n: 3, f: "me", k: "calculo", p: `Qual destas ligações é a mais polar: ${g.map(txt).join(", ")}?`, a: [txt(ord[0]), ...ord.slice(1).map(txt)], o: "d",
    e: `A polaridade cresce com a diferença de eletronegatividade (Pauling): ${ord.map(l => `${txt(l)} ${num(dEN(l).toFixed(2))}`).join("; ")}.` });
}

/* ================= moléculas do GeoMol ================= */
const GEOS = ["Linear", "Angular", "Trigonal plana", "Piramidal trigonal", "Tetraédrica", "Bipiramidal trigonal", "Octaédrica", "Gangorra", "Em T", "Quadrado planar", "Piramidal quadrada", "Bipiramidal pentagonal"];
const simples = m => !m.multicentro && !m.eletron_desemparelhado;
const low = g => g.toLowerCase().replace(/^em t$/, "em T");
const quem = m => `${m.formula} (${m.nome.replace(/ \(.*\)$/, "").toLowerCase()})`;
const nivelD = m => m.dominios >= 7 ? 5 : m.dominios >= 5 ? 4 : (m.pares_isolados_central || 0) > 0 ? 3 : 2;
const neutra = m => !m.carga;
const HIB = { 2: "sp", 3: "sp²", 4: "sp³", 5: "sp³d", 6: "sp³d²", 7: "sp³d³" };

for (const m of MOLS) {
  const g = m.geo_molecular.nome, ge = m.geo_eletronica.nome, c = m.elemento_central, pi = m.pares_isolados_central || 0;
  /* 9. geometria molecular (metade pede para olhar o modelo 3D) */
  const olhar = hash(m.id) % 2 === 0;
  me(`geo-${m.id}`, "geometria", nivelD(m), olhar ? "modelo-3d" : "conceito",
    olhar ? `Abra o modelo 3D de ${quem(m)} e gire a molécula. Qual é a geometria dela?` : `Qual é a geometria molecular de ${quem(m)}?`, g, GEOS,
    simples(m) ? `O ${c} tem ${m.dominios} regiões de elétrons (${m.pares_ligantes ?? m.dominios - pi} com ligantes e ${pi} ${pi === 1 ? "par isolado" : "pares isolados"}): notação ${m.axe}. Arranjo dos pares: ${low(ge)}; forma da molécula (só os átomos): ${low(g)}.`
               : `${m.detalhe ? String(m.detalhe).replace(/<[^>]+>/g, "").slice(0, 240) : `Geometria ${low(g)}, pela teoria VSEPR.`}`, { m: m.id });
  /* 10. polar ou apolar (só neutras com valor) */
  if (neutra(m) && m.polaridade && m.polaridade.polar !== null && m.polaridade.polar !== undefined) {
    const polar = !!m.polaridade.polar, afirma = hash("pol" + m.id) % 2 === 0, mu = m.polaridade.dipolo_D;
    vf(`pol-${m.id}`, "polaridade", m.dominios >= 5 ? 4 : 3, "conceito", `A molécula ${quem(m)} é ${afirma ? "polar" : "apolar"}.`, afirma === polar,
      polar ? `É polar: na geometria ${low(g)}, os dipolos das ligações não se anulam${mu ? ` (momento de dipolo ≈ ${num(mu)} D)` : ""}.`
            : `É apolar: a geometria ${low(g)} é simétrica e os dipolos das ligações se anulam (momento de dipolo zero).`, { m: m.id });
  }
  if (!simples(m)) continue;
  /* 11. pares isolados no átomo central */
  me(`par-${m.id}`, "geometria", m.dominios >= 5 ? 4 : 3, "lewis", `Na estrutura de Lewis de ${quem(m)}, quantos pares de elétrons isolados (não ligantes) há no átomo central (${c})?`, pi, [0, 1, 2, 3],
    `Notação ${m.axe}: o “E” conta os pares isolados do átomo central. O ${c} tem ${m.dominios} regiões de elétrons, ${pi} delas ${pi === 1 ? "é par isolado" : "são pares isolados"}.`, { m: m.id });
  /* 12. notação AXE */
  const AXEs = ["AX₂", "AX₃", "AX₄", "AX₂E", "AX₂E₂", "AX₃E", "AX₅", "AX₄E", "AX₃E₂", "AX₂E₃", "AX₆", "AX₅E", "AX₄E₂", "AX₇"];
  me(`axe-${m.id}`, "geometria", Math.max(4, nivelD(m)), "lewis", `Qual é a notação VSEPR (AXₙEₘ) de ${quem(m)}?`, m.axe, AXEs,
    `A = átomo central (${c}); X = átomos ligados a ele (${m.dominios - pi}); E = pares isolados do central (${pi}). Notação ${m.axe}, geometria ${low(g)}.`, { m: m.id });
  /* 13. arranjo dos pares (geometria eletrônica) quando difere da molecular */
  if (ge !== g) me(`gel-${m.id}`, "geometria", m.dominios >= 5 ? 5 : 4, "modelo-3d", `Em ${quem(m)}, como se arrumam as ${m.dominios} regiões de elétrons em volta do ${c} (geometria eletrônica)?`, ge, GEOS.filter(x => x !== g),
    `Contando ligações e pares isolados, são ${m.dominios} regiões: arranjo ${low(ge)}. Como ${pi === 1 ? "um deles é par isolado" : `${pi} são pares isolados`}, a forma da molécula é ${low(g)}.`, { m: m.id });
  /* 14. hibridização do átomo central (modelo simplificado para a camada expandida) */
  me(`hib-${m.id}`, "orbitais", m.dominios >= 5 ? 5 : 4, "conceito", `Qual é a hibridização do átomo central (${c}) em ${quem(m)}?`, HIB[m.dominios], Object.values(HIB),
    `${m.dominios} regiões de elétrons em volta do ${c} → ${HIB[m.dominios]}.${m.dominios >= 5 ? " Para camada expandida, a hibridização com orbitais d é um modelo simplificado; cálculos modernos descrevem essas ligações de outro jeito." : ""}`, { m: m.id });
}

/* 15a. interação predominante entre as moléculas (só neutras com polaridade conhecida) */
const ligaH = m => m.ligacoes.some(l => { const a = m.atomos[l.a].el, b = m.atomos[l.b].el; return (a === "H" && ["N", "O", "F"].includes(b)) || (b === "H" && ["N", "O", "F"].includes(a)); });
for (const m of MOLS) {
  if (!neutra(m) || !m.polaridade || m.polaridade.polar === null || m.polaridade.polar === undefined) continue;
  const h = ligaH(m), pol = !!m.polaridade.polar, certa = h ? "Ligação de hidrogênio" : pol ? "Dipolo-dipolo (dipolo permanente)" : "Forças de London (dipolo induzido)";
  me(`int-${m.id}`, "intermoleculares", h || !pol ? 2 : 3, "identificar-ligacao", `Qual é a interação mais forte entre as moléculas de ${quem(m)}, no líquido ou no sólido?`, certa,
    ["Ligação de hidrogênio", "Dipolo-dipolo (dipolo permanente)", "Forças de London (dipolo induzido)", "Ligação iônica"],
    h ? `Há H ligado a ${m.ligacoes.map(l => [m.atomos[l.a].el, m.atomos[l.b].el]).find(([a, b]) => a === "H" || b === "H").find(x => x !== "H")}, muito eletronegativo: as moléculas fazem ligações de hidrogênio (e também London).` :
    pol ? `A molécula é polar${m.polaridade.dipolo_D ? ` (≈ ${num(m.polaridade.dipolo_D)} D)` : ""}, sem H ligado a N, O ou F: a interação mais forte é dipolo-dipolo (há London também).` :
    `A molécula é apolar: entre elas só há forças de London, que crescem com o número de elétrons.`, { m: m.id });
}

/* 15b. o átomo central e a regra do octeto */
for (const m of MOLS) {
  if (!simples(m) || m.ressonancia) continue;
  const ic = m.centros[0].atomo, lc = m.ligacoes.filter(l => l.a === ic || l.b === ic), e = 2 * lc.reduce((s, l) => s + l.ordem, 0) + 2 * (m.pares_isolados_central || 0), c = m.elemento_central, certa = e < 8 ? "Fica com menos de oito elétrons (octeto incompleto)" : e === 8 ? "Fica com oito elétrons (segue o octeto)" : "Fica com mais de oito elétrons (camada de valência expandida)";
  me(`oct-${m.id}`, "octeto", e === 8 ? 2 : 3, "lewis", `Em ${quem(m)}, quantos elétrons ficam em volta do átomo central (${c}), contando ligações e pares isolados?`, certa,
    ["Fica com menos de oito elétrons (octeto incompleto)", "Fica com oito elétrons (segue o octeto)", "Fica com mais de oito elétrons (camada de valência expandida)"],
    `O ${c} faz ${[1, 2, 3].map(o => [o, lc.filter(l => l.ordem === o).length]).filter(x => x[1]).map(([o, k]) => `${k} ${["", "ligaç", "dupl", "tripl"][o]}${o === 1 ? (k === 1 ? "ão simples" : "ões simples") : (k === 1 ? "a" : "as")}`).join(" e ")}${(m.pares_isolados_central || 0) ? ` e tem ${m.pares_isolados_central} ${m.pares_isolados_central === 1 ? "par isolado" : "pares isolados"}` : ""}: ${e} elétrons em volta (cada ligação simples conta 2, a dupla 4, a tripla 6, e cada par isolado 2).${e < 8 ? ` O ${c} é uma exceção à regra do octeto.` : e > 8 ? ` Só átomos do 3º período em diante, como o ${c}, comportam mais de oito.` : ""}`, { m: m.id, nd: 2 });
}

/* 15. ângulo de ligação */
const ANG = [180, 120, 109.5, 107, 104.5, 90];
for (const m of MOLS) {
  const a = (m.angulos || []).find(x => x.experimental !== null && x.experimental !== undefined); if (!a) continue;
  const v = +a.experimental, certa = `${num(v)}°`, pool = ANG.filter(x => Math.abs(x - v) > 3).map(x => `${num(x)}°`);
  if (pool.length < 3) continue;
  me(`ang-${m.id}`, "geometria", v === a.ideal ? 3 : 4, "modelo-3d", `Qual é, aproximadamente, o ângulo ${a.rotulo} em ${quem(m)}?`, certa, pool,
    `Valor medido: ${certa}${v !== a.ideal ? `, um pouco diferente do ideal da geometria (${num(a.ideal)}°), porque pares isolados e ligações múltiplas repelem mais` : `, o mesmo do arranjo ideal`}.`, { m: m.id });
}

/* 16. ligações sigma e pi */
for (const m of MOLS) {
  if (m.carga || !m.ligacoes?.length) continue;
  const s = m.ligacoes.length, p = m.ligacoes.reduce((t, l) => t + (l.ordem - 1), 0);
  if (p === 0 && s < 3) continue;
  const f = (a, b) => `${a} σ e ${b} π`, pool = [f(s + p, 0), f(s, p + 1), f(s - 1, p), f(s + p, p), f(s, Math.max(0, p - 1)), f(s + 1, p)];
  me(`sp-${m.id}`, "orbitais", p >= 2 ? 4 : 3, "lewis", `Quantas ligações sigma (σ) e pi (π) há em ${quem(m)}?`, f(s, p), pool,
    `Cada par de átomos ligados tem uma ligação σ; as ligações duplas e triplas acrescentam π (uma e duas). ${m.formula}: ${s} ligações entre átomos, ${p} π.${m.ressonancia ? " A molécula tem ressonância; a contagem vale para cada estrutura." : ""}`, { m: m.id });
}

/* ================= associação e classificação ================= */
/* 17. classificar elementos */
const CLS = [["Na", "Cl", "Fe", "O", "Ne", "K"], ["Mg", "S", "Cu", "N", "Ar", "F"], ["Ca", "P", "Zn", "I", "He", "C"], ["Al", "Br", "Ag", "O", "Kr", "Li"]];
CLS.forEach((g, k) => add({ id: `cls-el-${k + 1}`, t: "propriedades", n: 1, f: "classif", k: "classificacao", p: "Classifique cada elemento.", grupos: ["Metal", "Ametal", "Gás nobre"], itens: g.map(s => [`${nome(s)} (${s})`, ["metal", "ametal", "nobre"].indexOf(el(s).tipo)]), o: "d",
  e: "Metais: poucos elétrons de valência, conduzem corrente. Ametais: tendem a ganhar ou compartilhar elétrons. Gases nobres: grupo 18, camada completa." }));
/* 18. classificar substâncias pelo tipo de ligação */
const SUBS = [[["NaCl", 0], ["H₂O", 1], ["Cobre (Cu)", 2], ["MgO", 0], ["CO₂", 1], ["Latão (Cu e Zn)", 2]], [["KBr", 0], ["NH₃", 1], ["Ferro (Fe)", 2], ["CaF₂", 0], ["CH₄", 1], ["Alumínio (Al)", 2]],
  [["Li₂O", 0], ["O₂", 1], ["Prata (Ag)", 2], ["CaCl₂", 0], ["HCl", 1], ["Bronze (Cu e Sn)", 2]], [["Al₂O₃", 0], ["N₂", 1], ["Sódio (Na)", 2], ["K₂S", 0], ["SO₂", 1], ["Zinco (Zn)", 2]]];
SUBS.forEach((g, k) => add({ id: `cls-lig-${k + 1}`, t: "ligacao", n: 2, f: "classif", k: "identificar-ligacao", p: "Classifique cada substância pelo tipo de ligação.", grupos: ["Iônica", "Covalente", "Metálica"], itens: g, o: "d",
  e: "Metal com ametal: iônica. Ametal com ametal: covalente. Metal puro ou liga metálica: metálica." }));
/* 19. classificar moléculas em polar e apolar */
const COMUNS = new Set(["co2", "h2o", "nh3", "ch4", "bf3", "ccl4", "chcl3", "ch3cl", "so2", "so3", "o3", "ch2o", "becl2", "nf3", "c2h2", "c2h4", "cis-c2h2cl2", "trans-c2h2cl2", "n2o", "cocl2"]);
const POLS = MOLS.filter(m => COMUNS.has(m.id) && neutra(m) && m.polaridade && m.polaridade.polar !== null && m.polaridade.polar !== undefined);
for (let k = 0; k < 4; k++) {
  const id = `cls-pol-${k + 1}`, r = sorteio(id), P = mistura(POLS.filter(m => m.polaridade.polar), r).slice(0, 3), A = mistura(POLS.filter(m => !m.polaridade.polar), r).slice(0, 3);
  add({ id, t: "polaridade", n: 3, f: "classif", k: "classificacao", p: "Classifique cada molécula em polar ou apolar.", grupos: ["Polar", "Apolar"], itens: mistura([...P.map(m => [m.formula, 0]), ...A.map(m => [m.formula, 1])], r), o: "d",
    e: `Polares: ${P.map(m => `${m.formula} (${low(m.geo_molecular.nome)})`).join(", ")}. Apolares: ${A.map(m => `${m.formula} (${low(m.geo_molecular.nome)}, simétrica)`).join(", ")}.` });
}
/* 20. associar elemento e íon */
const ASS = [["Na", "Mg", "Al", "Cl"], ["K", "Ca", "O", "N"], ["Li", "S", "F", "Ga"], ["Sr", "Br", "P", "Rb"]];
ASS.forEach((g, k) => add({ id: `ass-ion-${k + 1}`, t: "ions", n: 2, f: "assoc", k: "formacao-ions", p: "Associe cada elemento ao íon que ele costuma formar.", pares: g.map(s => [`${nome(s)} (${s})`, s + carga(IONS[s])]), o: "d",
  e: "Metais dos grupos 1, 2 e 13 perdem 1, 2 e 3 elétrons. Ametais dos grupos 15, 16 e 17 ganham 3, 2 e 1." }));
/* 21. associar molécula e geometria */
const GAS = [["co2", "h2o", "nh3", "ch4"], ["bf3", "sf6", "pf5", "becl2"], ["so2", "xef4", "sf4", "clf3"], ["ch2o", "if5", "ccl4", "xef2"]];
GAS.forEach((g, k) => { const ms = g.map(id => MOLS.find(m => m.id === id)); if (new Set(ms.map(m => m.geo_molecular.nome)).size !== 4) throw new Error("geometrias repetidas em " + g);
  add({ id: `ass-geo-${k + 1}`, t: "geometria", n: k < 2 ? 3 : 4, f: "assoc", k: "modelo-3d", p: "Associe cada molécula à sua geometria.", pares: ms.map(m => [m.formula, m.geo_molecular.nome]), o: "d",
    e: ms.map(m => `${m.formula}: ${m.axe}, ${low(m.geo_molecular.nome)}`).join("; ") + "." }); });

/* ================= autorais ================= */
for (const [id, t, n, f, p, certa, outras, e] of AUTORAIS) add(f === "vf" ? { id, t, n, f, k: "contexto", p, v: certa, e, o: "a" } : { id, t, n, f, k: "contexto", p, a: [certa, ...outras], e, o: "a" });

/* ================= saída ================= */
const porN = [1, 2, 3, 4, 5].map(n => Q.filter(q => q.n === n).length), porT = {};
Q.forEach(q => porT[q.t] = (porT[q.t] || 0) + 1);
const cab = `/* Ludo das Ligações Químicas · banco de questões (${Q.length}). GERADO por scripts/gerar-questoes.mjs: não edite à mão.
   Campos: id · t tema (cartas.js TEMAS) · n nível 1 Iniciante a 5 Especialista · f formato (me, vf, classif, assoc) · k tipo
   · p pergunta · a alternativas (a[0] é a certa; a tela embaralha) · v verdadeiro/falso · grupos/itens · pares · e explicação
   · m molécula do GeoMol (botão Ver em 3D) · o origem (d = gerada dos dados conferidos; a = autoral).
   Por nível: ${porN.join(" / ")}. */\n`;
writeFileSync(new URL("js/conteudo/questoes.js", raiz), cab + "export const QUESTOES = " + JSON.stringify(Q, null, 0).replace(/\},\{/g, "},\n{") + ";\n");
console.log(Q.length, "questões; por nível", porN.join("/"), "; por tema", JSON.stringify(porT), "; autorais", Q.filter(q => q.o === "a").length);
