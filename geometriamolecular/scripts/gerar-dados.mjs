/* Gera os arquivos de dados científicos da plataforma a partir de moleculas-spec.mjs.
   Uso (na pasta geometriamolecular):  node scripts/gerar-dados.mjs
   Saída: dados/moleculas.json, dados/geometrias.json, dados/elementos.json */
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { MOLECULAS, GEOMETRIAS, REFERENCIAS } from "./moleculas-spec.mjs";
import { classificar, direcoesComAngulos, direcoesParesTerminais, notacaoAXE, v, DEG, SINONIMOS, FORMAS, GEO_ELETRONICA, direcoesIdeais } from "../js/vsepr.js";
import { comprimento, paresTerminal, cargaFormal, EL } from "../js/quimica.js";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const r3 = a => v.r(a, 3);
const erros = [];

/* ---------- Lewis em 2D (ângulos em graus, 0 = direita, 90 = cima) ---------- */
function anguloLigantes2D(n, E){
  const k = `${n},${E}`;
  const T = {
    "1": [0], "2": [180, 0],
    "3,0": [90, 210, 330], "3": [180, 0, 270], "3,2": [90, 270, 0],
    "4,0": [90, 180, 0, 270], "4,1": [90, 270, 30, 330], "4,2": [45, 135, 225, 315],
    "5,0": [90, 180, 0, 235, 305], "5,1": [90, 180, 0, 215, 325],
    "6": [90, 270, 30, 150, 210, 330],
    "7": Array.from({ length: 7 }, (_, i) => 90 + i * 360 / 7)
  };
  return T[k] || T[String(n)];
}
function anguloPares2D(n, E, radical){
  const T = { "2,1": [90], "2,2": [90, 270], "2,3": [90, 225, 315], "3,1": [90], "3,2": [150, 210],
              "4,1": [180], "4,2": [90, 270], "5,1": [270] };
  const lista = T[`${n},${E + radical}`] || [];
  return lista;
}
function paresTerminais2D(a, k){
  const fora = a; // a direção do central para o terminal é a mesma "para fora"
  if (k === 1) return [fora];
  if (k === 2) return [fora + 90, fora - 90];
  if (k === 3) return [fora, fora + 90, fora - 90];
  return [];
}
const norm360 = a => ((a % 360) + 360) % 360;

/* ---------- moléculas com um átomo central ---------- */
function montarSimples(m){
  const L = m.ligantes.map(([el, ordem]) => ({ el, ordem }));
  const E = m.E || 0, rad = m.radical || 0, n = L.length;
  const cls = classificar(n, E + rad);
  if (!cls.ok) throw new Error(m.id + ": " + cls.motivo);
  const { ligantes: dl, pares: dp } = direcoesComAngulos(n, E + rad, m.exp);
  const somaOrdens = L.reduce((s, l) => s + l.ordem, 0);
  const atomos = [{ el: m.central, pos: [0, 0, 0], central: true, pares: E, radical: rad, fc: cargaFormal(m.central, E, somaOrdens, rad) }];
  const ligacoes = [];
  const pares = [];
  // ordem média nas espécies com ressonância (ligações equivalentes)
  const grupos = {};
  L.forEach(l => { (grupos[l.el] = grupos[l.el] || []).push(l.ordem); });
  L.forEach((l, i) => {
    const d = comprimento(m.central, l.el, l.ordem);
    const pos = r3(v.mul(dl[i], d));
    const k = paresTerminal(l.el, l.ordem);
    atomos.push({ el: l.el, pos, central: false, pares: k, fc: cargaFormal(l.el, k, l.ordem) });
    const lig = { a: 0, b: i + 1, ordem: l.ordem };
    if (m.ressonancia) { const g = grupos[l.el]; lig.ordem_media = Math.round(g.reduce((s, o) => s + o, 0) / g.length * 100) / 100; }
    ligacoes.push(lig);
    direcoesParesTerminais(dl[i], k).forEach(dir => pares.push({ atomo: i + 1, dir: r3(dir), eletrons: 2 }));
  });
  // as primeiras E direções são pares; as que sobram (radical) são um elétron sozinho
  dp.forEach((dir, k) => pares.push({ atomo: 0, dir: r3(dir), eletrons: k < E ? 2 : 1 }));

  // Lewis 2D
  const ang = anguloLigantes2D(n, E);
  const at2d = [[0, 0], ...ang.map(a => [Math.round(Math.cos(a * DEG) * 1000) / 1000, Math.round(Math.sin(a * DEG) * 1000) / 1000])];
  const pares2d = [{ atomo: 0, angulos: anguloPares2D(n, E, rad).slice(0, E), radical: rad ? anguloPares2D(n, E, rad).slice(E) : [] }];
  ang.forEach((a, i) => pares2d.push({ atomo: i + 1, angulos: paresTerminais2D(a, atomos[i + 1].pares).map(norm360), radical: [] }));
  const centros = [{ atomo: 0, n, E, radical: rad, axe: notacaoAXE(n, E + rad), axeHtml: notacaoAXE(n, E + rad, true), D: cls.D,
                     geo_eletronica: cls.eletronica, geo_molecular: { id: cls.molecular.id, nome: cls.molecular.nome } }];
  return { atomos, ligacoes, pares, centros, lewis: { atomos2d: at2d, pares: pares2d } };
}

/* ---------- moléculas com dois átomos centrais (regra 3 do VSEPR) ---------- */
function montarCustom(m){
  const C = "C";
  const atomos = [], ligacoes = [], pares = [];
  const addAt = (el, pos, central, nPares = 0) => { atomos.push({ el, pos: r3(pos), central, pares: nPares, fc: 0 }); return atomos.length - 1; };
  if (m.custom === "etino") {
    const dCC = comprimento(C, C, 3), dCH = comprimento(C, "H", 1);
    const c1 = addAt(C, [-dCC / 2, 0, 0], true), c2 = addAt(C, [dCC / 2, 0, 0], true);
    const h1 = addAt("H", [-dCC / 2 - dCH, 0, 0], false), h2 = addAt("H", [dCC / 2 + dCH, 0, 0], false);
    ligacoes.push({ a: c1, b: c2, ordem: 3 }, { a: c1, b: h1, ordem: 1 }, { a: c2, b: h2, ordem: 1 });
    return finalizarCustom(m, atomos, ligacoes, pares, [c1, c2], 2);
  }
  // eteno e dicloroetenos: tudo no plano xy
  const dCC = comprimento(C, C, 2);
  const hcc = m.custom === "eteno" ? 121.3 : 120;
  const c1 = addAt(C, [-dCC / 2, 0, 0], true), c2 = addAt(C, [dCC / 2, 0, 0], true);
  ligacoes.push({ a: c1, b: c2, ordem: 2 });
  const subs = {
    eteno: [["H", "H"], ["H", "H"]],               // [cima, baixo] em cada C
    dicloro_cis: [["Cl", "H"], ["Cl", "H"]],
    dicloro_trans: [["Cl", "H"], ["H", "Cl"]]
  }[m.custom];
  [[c1, -1], [c2, 1]].forEach(([c, lado], k) => {
    subs[k].forEach((el, j) => {
      const sinal = j === 0 ? 1 : -1;
      const a = (180 - hcc) * DEG; // ângulo com o eixo x, para fora da ligação C=C
      const dir = [lado * Math.cos(a), sinal * Math.sin(a), 0];
      const d = comprimento(C, el, 1);
      const p = v.add(atomos[c].pos, v.mul(dir, d));
      const kp = paresTerminal(el, 1);
      const idx = addAt(el, p, false, kp);
      ligacoes.push({ a: c, b: idx, ordem: 1 });
      direcoesParesTerminais(dir, kp).forEach(dd => pares.push({ atomo: idx, dir: r3(dd), eletrons: 2 }));
    });
  });
  return finalizarCustom(m, atomos, ligacoes, pares, [c1, c2], 3);
}
function finalizarCustom(m, atomos, ligacoes, pares, centrosIdx, n){
  const cls = classificar(n, 0);
  const centros = centrosIdx.map(i => ({ atomo: i, n, E: 0, radical: 0, axe: notacaoAXE(n, 0), axeHtml: notacaoAXE(n, 0, true), D: n,
    geo_eletronica: cls.eletronica, geo_molecular: { id: cls.molecular.id, nome: cls.molecular.nome } }));
  // cargas formais
  atomos.forEach((a, i) => {
    const soma = ligacoes.filter(l => l.a === i || l.b === i).reduce((s, l) => s + l.ordem, 0);
    a.fc = cargaFormal(a.el, a.pares, soma);
  });
  // Lewis 2D: projeção no plano xy (as moléculas são planas ou lineares), escala ~1 por ligação
  const atomos2d = atomos.map(a => [Math.round(a.pos[0] / 1.25 * 1000) / 1000, Math.round(a.pos[1] / 1.25 * 1000) / 1000]);
  const pares2d = atomos.map((a, i) => {
    if (!a.pares) return { atomo: i, angulos: [], radical: [] };
    const lig = ligacoes.find(l => l.a === i || l.b === i);
    const o = atomos[lig.a === i ? lig.b : lig.a];
    const fora = Math.atan2(a.pos[1] - o.pos[1], a.pos[0] - o.pos[0]) / DEG;
    return { atomo: i, angulos: paresTerminais2D(fora, a.pares).map(x => Math.round(norm360(x))), radical: [] };
  });
  return { atomos, ligacoes, pares, centros, lewis: { atomos2d, pares: pares2d } };
}

/* ---------- monta e confere ---------- */
const moleculas = MOLECULAS.map(m => {
  const g = m.custom ? montarCustom(m) : montarSimples(m);
  const cargaCalc = g.atomos.reduce((s, a) => s + a.fc, 0);
  if (cargaCalc !== m.carga) erros.push(`${m.id}: soma das cargas formais = ${cargaCalc}, mas a carga declarada é ${m.carga}`);
  const c0 = g.centros[0];
  const multicentro = g.centros.length > 1;
  const fontes = [...new Set(["AJ", ...m.angulos.map(a => a[3]).filter(Boolean), m.fonteExtra].filter(Boolean))];
  return {
    id: m.id, formula: m.formula, nome: m.nome, carga: m.carga, destaque_medio: !!m.medio,
    multicentro, centros: g.centros,
    axe: multicentro ? g.centros.map(c => c.axe).join(" + ") : c0.axe,
    axeHtml: multicentro ? `${c0.axeHtml} em cada C` : c0.axeHtml,
    geo_eletronica: multicentro ? { id: c0.geo_eletronica.id, nome: `${c0.geo_eletronica.nome} em cada C` } : c0.geo_eletronica,
    geo_molecular: multicentro ? { id: c0.geo_molecular.id, nome: m.custom === "etino" ? "Linear" : "Plana (trigonal plana em cada C)" } : c0.geo_molecular,
    elemento_central: multicentro ? "C (dois átomos centrais)" : g.atomos[0].el,
    n_atomos: g.atomos.length,
    dominios: c0.D, pares_ligantes: c0.n, pares_isolados_central: c0.E, eletron_desemparelhado: !!c0.radical,
    atomos: g.atomos, ligacoes: g.ligacoes, pares_isolados: g.pares,
    angulos: m.angulos.map(([rotulo, ideal, experimental, fonte]) => ({ rotulo, ideal, experimental, fonte })),
    polaridade: { polar: m.polar, dipolo_D: m.dipolo, fonte: m.dipolo !== null && m.dipolo !== undefined ? (["h2o", "nh3", "o3", "co2", "bf3", "ch4", "cis-c2h2cl2", "trans-c2h2cl2"].includes(m.id) ? "AJ" : "CRC") : null },
    ressonancia: !!m.ressonancia, lewis: { ...g.lewis, obs: m.obsLewis || null },
    pdf: m.pdf, cotidiano: m.cotidiano, detalhe: m.detalhe, referencias: fontes
  };
});

/* ---------- geometrias ---------- */
const geometrias = GEOMETRIAS.map(g => ({
  ...g,
  sinonimos: SINONIMOS[g.id] || [],
  tipos: g.tipos.map(([n, E]) => {
    const f = FORMAS[`${n},${E}`], dirs = direcoesIdeais(n, E);
    return { n, E, axe: notacaoAXE(n, E), axeHtml: notacaoAXE(n, E, true), geo_eletronica: GEO_ELETRONICA[n + E],
             angulos_ideais: f.angulos, ligantes: dirs.ligantes.map(r3), pares: dirs.pares.map(r3) };
  })
}));
geometrias.forEach(g => g.exemplos.forEach(id => { if (!moleculas.find(m => m.id === id)) erros.push(`geometria ${g.id}: exemplo ${id} não existe`); }));

/* ---------- tabela periódica (118 elementos) ---------- */
const SIMBOLOS = "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og".split(" ");
const NOMES = ("Hidrogênio Hélio Lítio Berílio Boro Carbono Nitrogênio Oxigênio Flúor Neônio Sódio Magnésio Alumínio Silício Fósforo Enxofre Cloro Argônio " +
  "Potássio Cálcio Escândio Titânio Vanádio Cromo Manganês Ferro Cobalto Níquel Cobre Zinco Gálio Germânio Arsênio Selênio Bromo Criptônio " +
  "Rubídio Estrôncio Ítrio Zircônio Nióbio Molibdênio Tecnécio Rutênio Ródio Paládio Prata Cádmio Índio Estanho Antimônio Telúrio Iodo Xenônio " +
  "Césio Bário Lantânio Cério Praseodímio Neodímio Promécio Samário Európio Gadolínio Térbio Disprósio Hólmio Érbio Túlio Itérbio Lutécio " +
  "Háfnio Tântalo Tungstênio Rênio Ósmio Irídio Platina Ouro Mercúrio Tálio Chumbo Bismuto Polônio Astato Radônio " +
  "Frâncio Rádio Actínio Tório Protactínio Urânio Netúnio Plutônio Amerício Cúrio Berquélio Califórnio Einstênio Férmio Mendelévio Nobélio Laurêncio " +
  "Rutherfórdio Dúbnio Seabórgio Bóhrio Hássio Meitnério Darmstádtio Roentgênio Copernício Nihônio Fleróvio Moscóvio Livermório Tenessino Oganessônio").split(" ");
// Eletronegatividade de Pauling (null quando não há valor usual)
const EN = [2.20,null,0.98,1.57,2.04,2.55,3.04,3.44,3.98,null,0.93,1.31,1.61,1.90,2.19,2.58,3.16,null,
  0.82,1.00,1.36,1.54,1.63,1.66,1.55,1.83,1.88,1.91,1.90,1.65,1.81,2.01,2.18,2.55,2.96,3.00,
  0.82,0.95,1.22,1.33,1.6,2.16,1.9,2.2,2.28,2.20,1.93,1.69,1.78,1.96,2.05,2.1,2.66,2.6,
  0.79,0.89,1.10,1.12,1.13,1.14,null,1.17,null,1.20,null,1.22,1.23,1.24,1.25,null,1.27,
  1.3,1.5,2.36,1.9,2.2,2.20,2.28,2.54,2.00,1.62,2.33,2.02,2.0,2.2,null,
  0.7,0.9,1.1,1.3,1.5,1.38,1.36,1.28,1.3,1.3,1.3,1.3,1.3,1.3,1.3,1.3,null,
  null,null,null,null,null,null,null,null,null,null,null,null,null,null,null];
function posicaoTabela(z){
  const lim = [[1, 2], [3, 10], [11, 18], [19, 36], [37, 54], [55, 86], [87, 118]];
  const per = lim.findIndex(([a, b]) => z >= a && z <= b) + 1;
  const ini = lim[per - 1][0];
  if (per === 1) return { per, grupo: z === 1 ? 1 : 18 };
  if (per <= 3) { const k = z - ini; return { per, grupo: k < 2 ? k + 1 : k + 11 }; }
  if (per <= 5) return { per, grupo: z - ini + 1 };
  const k = z - ini; // períodos 6 e 7
  if (k < 2) return { per, grupo: k + 1 };
  if (k <= 16) return { per, grupo: null, bloco_f: true };
  return { per, grupo: k - 13 };
}
function categoria(s, z, p){
  const C = {
    alcalino: "Li Na K Rb Cs Fr", alcalino_terroso: "Be Mg Ca Sr Ba Ra", halogenio: "F Cl Br I At Ts",
    gas_nobre: "He Ne Ar Kr Xe Rn Og", nao_metal: "H C N O P S Se", semimetal: "B Si Ge As Sb Te",
    pos_transicao: "Al Ga In Sn Tl Pb Bi Po Nh Fl Mc Lv"
  };
  for (const [k, l] of Object.entries(C)) if (l.split(" ").includes(s)) return k;
  if (z >= 57 && z <= 71) return "lantanideo";
  if (z >= 89 && z <= 103) return "actinideo";
  return "transicao";
}
const SUP = d => String(d).split("").map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c]).join("");
const elementos = SIMBOLOS.map((s, i) => {
  const z = i + 1, p = posicaoTabela(z), cat = categoria(s, z, p);
  const g = p.grupo;
  let valencia = null, config = null;
  if (g && (g <= 2 || g >= 13)) {
    valencia = g <= 2 ? g : g - 10;
    if (s === "He") valencia = 2;
    const sN = g <= 2 ? g : 2, pN = g >= 13 ? g - 12 : 0;
    config = s === "He" ? "1s²" : `${p.per}s${SUP(sN)}` + (pN ? ` ${p.per}p${SUP(pN)}` : "");
  }
  const base = EL[s];
  return {
    z, simbolo: s, nome: NOMES[i], periodo: p.per, grupo: g, bloco_f: !!p.bloco_f, categoria: cat,
    eletronegatividade: EN[i], eletrons_valencia: valencia, config_valencia: config,
    construtor: base ? base.papel : null,
    expande_octeto: base ? base.per >= 3 : null
  };
});
if (elementos.length !== 118 || NOMES.length !== 118 || EN.length !== 118) erros.push(`tabela periódica incompleta: ${elementos.length}/${NOMES.length}/${EN.length}`);

if (erros.length) { console.error("ERROS:\n - " + erros.join("\n - ")); process.exit(1); }
mkdirSync(join(RAIZ, "dados"), { recursive: true });
const cab = { gerado_por: "scripts/gerar-dados.mjs", fonte_principal: REFERENCIAS.AJ, aviso: "Ângulos 'ideal' vêm do modelo VSEPR; 'experimental' são valores medidos de referência (ver fonte). Coordenadas aproximadas (raios covalentes)." };
writeFileSync(join(RAIZ, "dados/moleculas.json"), JSON.stringify({ ...cab, referencias: REFERENCIAS, moleculas }, null, 1));
writeFileSync(join(RAIZ, "dados/geometrias.json"), JSON.stringify({ ...cab, geometrias }, null, 1));
writeFileSync(join(RAIZ, "dados/elementos.json"), JSON.stringify({ fonte: "IUPAC (nomes em português do Brasil); eletronegatividade de Pauling", elementos }));
console.log(`OK: ${moleculas.length} moléculas/íons, ${geometrias.length} geometrias, ${elementos.length} elementos.`);
