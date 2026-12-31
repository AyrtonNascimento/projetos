/* Ludo das Ligações Químicas · elementos do 1º ao 5º período (Z = 1 a 54), sem DOM.
   Eletronegatividade de Pauling (gases nobres leves sem valor). Distribuição pela ordem de energia
   (diagrama de Linus Pauling), com as exceções medidas (Cr, Cu, Nb, Mo, Ru, Rh, Pd, Ag).
   "semi": comportamento intermediário entre metal e ametal (alguns livros chamam de semimetal; a IUPAC não usa o termo). */
const D = `H Hidrogênio 2.20|He Hélio|Li Lítio 0.98|Be Berílio 1.57|B Boro 2.04|C Carbono 2.55|N Nitrogênio 3.04|O Oxigênio 3.44|F Flúor 3.98|Ne Neônio|
Na Sódio 0.93|Mg Magnésio 1.31|Al Alumínio 1.61|Si Silício 1.90|P Fósforo 2.19|S Enxofre 2.58|Cl Cloro 3.16|Ar Argônio|
K Potássio 0.82|Ca Cálcio 1.00|Sc Escândio 1.36|Ti Titânio 1.54|V Vanádio 1.63|Cr Crômio 1.66|Mn Manganês 1.55|Fe Ferro 1.83|Co Cobalto 1.88|Ni Níquel 1.91|Cu Cobre 1.90|Zn Zinco 1.65|Ga Gálio 1.81|Ge Germânio 2.01|As Arsênio 2.18|Se Selênio 2.55|Br Bromo 2.96|Kr Criptônio 3.00|
Rb Rubídio 0.82|Sr Estrôncio 0.95|Y Ítrio 1.22|Zr Zircônio 1.33|Nb Nióbio 1.6|Mo Molibdênio 2.16|Tc Tecnécio 1.9|Ru Rutênio 2.2|Rh Ródio 2.28|Pd Paládio 2.20|Ag Prata 1.93|Cd Cádmio 1.69|In Índio 1.78|Sn Estanho 1.96|Sb Antimônio 2.05|Te Telúrio 2.1|I Iodo 2.66|Xe Xenônio 2.60`;
const AMETAIS = new Set(["H", "C", "N", "O", "F", "P", "S", "Cl", "Se", "Br", "I"]), SEMI = new Set(["B", "Si", "Ge", "As", "Sb", "Te"]), NOBRES = new Set(["He", "Ne", "Ar", "Kr", "Xe"]);
const ION = { H: "H⁺ (em ácidos) ou H⁻ (hidreto, com metais muito ativos)", Li: "Li⁺", Na: "Na⁺", K: "K⁺", Rb: "Rb⁺", Be: "Be²⁺ (mas os compostos de berílio têm muito caráter covalente)", Mg: "Mg²⁺", Ca: "Ca²⁺", Sr: "Sr²⁺",
  Al: "Al³⁺", Ga: "Ga³⁺", In: "In³⁺", N: "N³⁻ (nitreto)", P: "P³⁻ (fosfeto)", O: "O²⁻ (óxido)", S: "S²⁻ (sulfeto)", Se: "Se²⁻ (seleneto)", F: "F⁻ (fluoreto)", Cl: "Cl⁻ (cloreto)", Br: "Br⁻ (brometo)", I: "I⁻ (iodeto)",
  Sc: "Sc³⁺", Ti: "Ti⁴⁺ (nos óxidos)", Cr: "Cr³⁺", Mn: "Mn²⁺", Fe: "Fe²⁺ e Fe³⁺", Co: "Co²⁺", Ni: "Ni²⁺", Cu: "Cu⁺ e Cu²⁺", Zn: "Zn²⁺", Y: "Y³⁺", Zr: "Zr⁴⁺", Pd: "Pd²⁺", Ag: "Ag⁺", Cd: "Cd²⁺", Sn: "Sn²⁺ e Sn⁴⁺" };
const ORDEM = ["1s", "2s", "2p", "3s", "3p", "4s", "3d", "4p", "5s", "4d", "5p"], CAP = { s: 2, p: 6, d: 10 };
/* exceções: elétrons em 5s/4s e d */
const EXC = { 24: [["4s", 1], ["3d", 5]], 29: [["4s", 1], ["3d", 10]], 41: [["5s", 1], ["4d", 4]], 42: [["5s", 1], ["4d", 5]], 44: [["5s", 1], ["4d", 7]], 45: [["5s", 1], ["4d", 8]], 46: [["5s", 0], ["4d", 10]], 47: [["5s", 1], ["4d", 10]] };
const SUP = n => String(n).split("").map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).join("");

function posicao(z){
  if (z <= 2) return [1, z === 1 ? 1 : 18];
  const ini = [0, 0, 3, 11, 19, 37], per = z < 11 ? 2 : z < 19 ? 3 : z < 37 ? 4 : 5, k = z - ini[per];
  if (per <= 3) return [per, k < 2 ? k + 1 : k + 11];
  return [per, k + 1];
}
export function distribuicao(z){
  let r = z; const sub = [];
  for (const s of ORDEM) { if (r <= 0) break; const n = Math.min(r, CAP[s[1]]); sub.push([s, n]); r -= n; }
  if (EXC[z]) EXC[z].forEach(([s, n]) => { const i = sub.findIndex(x => x[0] === s); if (i >= 0) sub[i][1] = n; });
  return sub.filter(x => x[1] > 0);
}
export const textoSub = sub => sub.map(([s, n]) => s + SUP(n)).join(" ");
export function camadas(sub){ const c = [0, 0, 0, 0, 0]; sub.forEach(([s, n]) => { c[+s[0] - 1] += n; }); while (c.length && !c[c.length - 1]) c.pop(); return c; }

export const ELEMENTOS = D.replace(/\n/g, "").split("|").map((x, i) => {
  const [s, nome, en] = x.trim().split(" "), z = i + 1, [periodo, grupo] = posicao(z);
  const tipo = NOBRES.has(s) ? "nobre" : AMETAIS.has(s) ? "ametal" : SEMI.has(s) ? "semi" : "metal";
  const sub = distribuicao(z), cam = camadas(sub), repr = grupo <= 2 || grupo >= 13;
  const val = repr ? cam[cam.length - 1] : null;
  return { z, s, nome, en: en ? +en : null, periodo, grupo, tipo, repr, sub, cam, val, ion: ION[s] || (NOBRES.has(s) ? "Não forma íons em condições comuns." : repr ? "Costuma fazer ligações covalentes; não forma um íon simples comum." : "Vários estados de oxidação; sem um íon simples mais comum.") };
});
export const el = s => ELEMENTOS.find(e => e.s === s);
export const CAMADAS = ["K", "L", "M", "N", "O"];
export const TIPOS = { metal: "Metal", ametal: "Ametal", semi: "Comportamento intermediário", nobre: "Gás nobre" };

/* símbolo de Lewis: os elétrons de valência em volta do símbolo, um por lado antes de formar pares (He: um par) */
export function pontosLewis(v, s){
  if (s === "He") return [2, 0, 0, 0];
  const lados = [0, 0, 0, 0]; for (let i = 0; i < v; i++) lados[i % 4]++;
  return lados;                                                     // [cima, direita, baixo, esquerda]
}
export function lewisAtomoSVG(s, v, { cor = "currentColor", tam = 92, carga = "", colchete = false } = {}){
  const L = pontosLewis(v, s), c = 50, d = 30, P = [];
  const lado = (k, n) => { const ang = [-90, 0, 90, 180][k] * Math.PI / 180, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
    const off = n === 2 ? [-6, 6] : [0]; off.forEach(o => P.push(`<circle cx="${(c + ux * d + nx * o).toFixed(1)}" cy="${(c + uy * d + ny * o).toFixed(1)}" r="4.2"/>`)); };
  L.forEach((n, k) => n && lado(k, n));
  const br = colchete ? `<path d="M14 12 H6 V88 H14 M86 12 H94 V88 H86" fill="none" stroke="${cor}" stroke-width="3"/>` : "";
  return `<svg viewBox="0 0 ${carga ? 134 : 100} 100" width="${tam * (carga ? 1.34 : 1)}" class="lewis-at" role="img" aria-label="${s} com ${v} ${v === 1 ? "elétron" : "elétrons"} de valência${carga ? ", carga " + carga : ""}">${br}<text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-size="34" font-weight="800" fill="${cor}">${s}</text><g fill="${cor}">${P.join("")}</g>${carga ? `<text x="97" y="24" font-size="24" font-weight="800" fill="${cor}">${carga}</text>` : ""}</svg>`;
}
