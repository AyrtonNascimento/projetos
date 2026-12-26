/* =========================================================
   Dominó Inorgânico · Química no cotidiano (Aprender)
   Situações reais com as substâncias do dominó: ilustração animada (SVG + CSS, parada com
   "menos movimento"), texto, equação quando houver e a molécula de cada substância.
   Os fatos são de livros didáticos e rótulos (INS 338, soro a 0,9%); nada é inventado.
   ========================================================= */
import { COMPOSTOS, FUNCOES } from "./dados.js?v=20261226k";
import { svg2D, bonitaF } from "./moleculas.js?v=20261226k";

const escH = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const bolhas = (n, x0, x1, y0, cor = "#fff", cls = "an-sobe") => Array.from({ length: n }, (_, i) => `<circle class="${cls}" style="animation-delay:${(i * 0.37 % 2.6).toFixed(2)}s" cx="${x0 + ((i * 37) % (x1 - x0))}" cy="${y0 - (i * 13) % 30}" r="${2 + (i % 3)}" fill="${cor}" opacity=".85"/>`).join("");

export const CENAS = [
  { id: "estomago", titulo: "O ácido do estômago e o antiácido", f: "acido", subs: ["HCl", "Al(OH)3", "MgO"],
    texto: "O suco gástrico contém ácido clorídrico (HCl): no estômago, o pH fica perto de 1,5 a 3,5. Esse ácido ajuda a digerir proteínas e elimina microrganismos. Na azia, antiácidos com hidróxido de alumínio ou óxido de magnésio neutralizam parte do ácido.",
    eq: "Al(OH)₃ + 3 HCl → AlCl₃ + 3 H₂O", alt: "Estômago com bolhas de ácido; um comprimido de antiácido cai e o indicador de pH sobe.",
    svg: `<path d="M88 30c-30 0-44 26-40 52 4 30 30 44 58 40 34-5 52-30 44-58-6-20-26-22-36-16-8 5-10-18-26-18z" fill="#f7b8c4" stroke="#b5485e" stroke-width="3"/>
      <path d="M58 92c14 14 44 18 70 2" fill="none" stroke="#e07a8f" stroke-width="10" stroke-linecap="round" class="an-onda"/>
      ${bolhas(9, 62, 132, 104, "#ffe36e")}<g class="an-cai"><rect x="150" y="20" width="22" height="10" rx="5" fill="#fff" stroke="#4a5b70"/><text x="161" y="28" font-size="7" text-anchor="middle" fill="#4a5b70">Al(OH)₃</text></g>
      <rect x="182" y="34" width="12" height="80" rx="6" fill="#e8eef6" stroke="#4a5b70"/><rect class="an-ph" x="184" y="84" width="8" height="28" rx="4" fill="#e5534b"/><text x="188" y="128" font-size="9" text-anchor="middle" fill="currentColor">pH</text>` },
  { id: "refri", titulo: "Refrigerante de cola: ácido e gás", f: "acido", subs: ["H3PO4", "CO2"],
    texto: "Nos refrigerantes de cola, o ácido fosfórico (H₃PO₄) é o acidulante: no rótulo, aparece como INS 338. As bolhas são de gás carbônico (CO₂), dissolvido sob pressão; ao abrir a garrafa, a pressão cai e o gás escapa.",
    eq: "CO₂ + H₂O ⇌ H₂CO₃", alt: "Copo de refrigerante escuro com bolhas subindo.",
    svg: `<path d="M70 26h80l-10 104H80z" fill="#3a1f14" stroke="#2a160e" stroke-width="3"/><path d="M70 26h80l-2 16H72z" fill="#d9b48a"/>
      ${bolhas(16, 82, 140, 124, "#f4e3c8")}<rect x="160" y="40" width="40" height="56" rx="6" fill="#fff" stroke="#4a5b70"/><text x="180" y="62" font-size="8" text-anchor="middle" fill="#132032">acidulante</text><text x="180" y="78" font-size="11" font-weight="800" text-anchor="middle" fill="#c62828">INS 338</text>` },
  { id: "bateria", titulo: "A bateria do carro", f: "acido", subs: ["H2SO4"],
    texto: "A bateria de chumbo-ácido dos carros usa uma solução de ácido sulfúrico (H₂SO₄) entre placas de chumbo e de óxido de chumbo. A reação química dentro dela produz a corrente elétrica que dá a partida no motor. O ácido é corrosivo: a bateria nunca deve ser aberta.",
    eq: "Pb + PbO₂ + 2 H₂SO₄ → 2 PbSO₄ + 2 H₂O", alt: "Bateria de carro com sinal de mais e de menos e uma faísca de eletricidade.",
    svg: `<rect x="44" y="44" width="132" height="80" rx="8" fill="#2b3a4f" stroke="#132032" stroke-width="3"/><rect x="62" y="32" width="20" height="14" fill="#c62828"/><rect x="140" y="32" width="20" height="14" fill="#1d4ed8"/>
      <text x="72" y="28" font-size="14" font-weight="800" text-anchor="middle" fill="currentColor">+</text><text x="150" y="28" font-size="14" font-weight="800" text-anchor="middle" fill="currentColor">−</text>
      <text x="110" y="92" font-size="16" font-weight="800" text-anchor="middle" fill="#ffd54a">H₂SO₄</text><path class="an-pisca" d="M188 50l-12 26h12l-10 26 24-34h-12l10-18z" fill="#ffd54a" stroke="#a87b00"/>` },
  { id: "sabao", titulo: "Sabão e desentupidor", f: "base", subs: ["NaOH", "KOH"],
    texto: "A soda cáustica (NaOH) reage com gorduras e forma sabão e glicerina: é a saponificação. Com hidróxido de potássio (KOH), sai um sabão mole, usado em sabões líquidos. Os desentupidores de soda dissolvem a gordura que entope o cano. Base forte: luvas e óculos.",
    eq: "gordura + NaOH → sabão + glicerina", alt: "Barra de sabão com espuma e bolhas subindo.",
    svg: `<rect x="56" y="78" width="104" height="44" rx="12" fill="#9fd3f5" stroke="#1d4ed8" stroke-width="3"/><text x="108" y="106" font-size="13" font-weight="800" text-anchor="middle" fill="#0d3b66">sabão</text>
      ${bolhas(14, 60, 170, 76, "#ffffff", "an-sobe lento")}<circle cx="70" cy="66" r="12" fill="#fff" stroke="#9fb4cc"/><circle cx="96" cy="58" r="16" fill="#fff" stroke="#9fb4cc"/><circle cx="128" cy="62" r="13" fill="#fff" stroke="#9fb4cc"/>` },
  { id: "limpeza", titulo: "Produtos de limpeza com amoníaco", f: "base", subs: ["NH4OH"],
    texto: "Limpadores com amoníaco têm amônia dissolvida em água (escrita como NH₄OH): a solução é básica e remove gordura de vidros e pisos. Nunca misture com água sanitária: forma gases tóxicos.",
    eq: "NH₃ + H₂O ⇌ NH₄⁺ + OH⁻", alt: "Borrifador de limpeza espirrando gotas em um vidro.",
    svg: `<rect x="60" y="56" width="50" height="72" rx="10" fill="#6fd0b0" stroke="#15803d" stroke-width="3"/><path d="M70 56v-14h30l14 10-14 4z" fill="#fff" stroke="#4a5b70"/>
      <text x="85" y="98" font-size="10" font-weight="800" text-anchor="middle" fill="#0b3d2b">NH₄OH</text><g class="an-borrifa">${[0, 1, 2, 3, 4].map(i => `<circle cx="${128 + i * 10}" cy="${48 + (i % 2) * 6}" r="3" fill="#8fd3ff"/>`).join("")}</g>
      <rect x="176" y="24" width="10" height="104" fill="#cfe6ff" stroke="#4a5b70"/>` },
  { id: "sal", titulo: "Sal de cozinha e soro fisiológico", f: "sal", subs: ["NaCl", "KCl"],
    texto: "O sal de cozinha é cloreto de sódio (NaCl). Na água, o cristal se desfaz em íons Na⁺ e Cl⁻ espalhados entre as moléculas de água. O soro fisiológico é uma solução de NaCl a 0,9%. O “sal light” troca parte do NaCl por cloreto de potássio (KCl).",
    eq: "NaCl(s) → Na⁺(aq) + Cl⁻(aq)", alt: "Cubo de sal se dissolvendo em água e soltando íons sódio e cloreto.",
    svg: `<rect x="40" y="70" width="150" height="58" rx="6" fill="#d7ecff" stroke="#4a8ac9" stroke-width="2"/><rect x="96" y="40" width="28" height="28" fill="#fff" stroke="#8aa0b8" stroke-width="2" class="an-encolhe"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<g class="an-espalha" style="animation-delay:${i * 0.4}s;--dx:${(i % 3 - 1) * 46}px;--dy:${30 + (i % 2) * 16}px"><circle cx="110" cy="56" r="7" fill="${i % 2 ? "#1ff01f" : "#ab5cf2"}" stroke="#1b2636"/><text x="110" y="59" font-size="6.5" font-weight="800" text-anchor="middle" fill="#10202f">${i % 2 ? "Cl⁻" : "Na⁺"}</text></g>`).join("")}` },
  { id: "calcario", titulo: "Giz, casca de ovo e mármore", f: "sal", subs: ["CaCO3"],
    texto: "Carbonato de cálcio (CaCO₃) forma a casca do ovo, o calcário, o mármore e muitos gizes escolares. Com vinagre (ácido acético), ele reage e solta bolhas de CO₂: dá para ver em casa com uma casca de ovo num copo de vinagre.",
    eq: "CaCO₃ + 2 CH₃COOH → Ca(CH₃COO)₂ + H₂O + CO₂", alt: "Casca de ovo num copo de vinagre soltando bolhas de gás carbônico.",
    svg: `<path d="M64 40h96l-8 90H72z" fill="#fff3c4" stroke="#8a7a3a" stroke-width="2" opacity=".9"/><ellipse cx="112" cy="96" rx="26" ry="20" fill="#fdfaf2" stroke="#b9a77a" stroke-width="2"/>
      ${bolhas(12, 88, 138, 82, "#ffffff")}<text x="112" y="122" font-size="9" text-anchor="middle" fill="#6b5a1e">vinagre</text>` },
  { id: "fertilizantes", titulo: "Fertilizantes na lavoura", f: "sal", subs: ["KCl", "NaNO3", "MgSO4", "H3PO4", "HNO3"],
    texto: "As plantas precisam de nitrogênio, fósforo e potássio (o NPK do adubo). O cloreto de potássio (KCl) fornece potássio; o nitrato de sódio (NaNO₃, o salitre do Chile) fornece nitrogênio; o sulfato de magnésio (MgSO₄) fornece magnésio. Os ácidos fosfórico e nítrico são usados para fabricar fertilizantes.",
    eq: "", alt: "Planta crescendo no solo enquanto grãos de adubo caem.",
    svg: `<rect x="30" y="104" width="170" height="26" fill="#8a5a33"/><path class="an-cresce" d="M115 104v-46" stroke="#15803d" stroke-width="5" stroke-linecap="round"/>
      <g class="an-cresce"><path d="M115 74c-18-4-28-16-30-28 16 2 28 12 30 28z" fill="#2fb35a"/><path d="M115 64c16-6 28-18 28-30-16 4-26 14-28 30z" fill="#25a853"/></g>
      ${[0, 1, 2, 3].map(i => `<circle class="an-cai" style="animation-delay:${i * 0.5}s" cx="${70 + i * 30}" cy="20" r="4" fill="${["#ab5cf2", "#3050f8", "#8aff00", "#ff8000"][i]}" stroke="#1b2636"/>`).join("")}` },
  { id: "cal", titulo: "Cal na construção e no solo", f: "oxido", subs: ["CaO"],
    texto: "A cal virgem é óxido de cálcio (CaO). Com água, ela vira cal hidratada, Ca(OH)₂, e esquenta muito. A cal entra na argamassa e na pintura de paredes, e o agricultor usa óxidos e carbonatos de cálcio para corrigir a acidez do solo (calagem).",
    eq: "CaO + H₂O → Ca(OH)₂ + calor", alt: "Balde de cal com ondas de calor subindo.",
    svg: `<path d="M64 60h92l-10 68H74z" fill="#cfd6df" stroke="#4a5b70" stroke-width="3"/><ellipse cx="110" cy="60" rx="46" ry="10" fill="#f4f6f9" stroke="#4a5b70" stroke-width="2"/>
      ${[0, 1, 2].map(i => `<path class="an-calor" style="animation-delay:${i * 0.5}s" d="M${88 + i * 22} 46c-8-8 8-14 0-22s8-14 0-20" fill="none" stroke="#e5534b" stroke-width="3" stroke-linecap="round"/>`).join("")}<text x="110" y="100" font-size="12" font-weight="800" text-anchor="middle" fill="#132032">CaO</text>` },
  { id: "chuva", titulo: "Chuva ácida", f: "oxido", subs: ["SO3", "H2SO4", "CaCO3"],
    texto: "A queima de carvão e de combustíveis com enxofre lança óxidos de enxofre no ar. O SO₃ reage com a água das nuvens e forma ácido sulfúrico: é a chuva ácida, que corrói estátuas de mármore (CaCO₃), acidifica lagos e prejudica plantas.",
    eq: "SO₃ + H₂O → H₂SO₄", alt: "Chaminé soltando fumaça para uma nuvem de onde cai chuva ácida sobre uma estátua.",
    svg: `<rect x="30" y="70" width="22" height="60" fill="#6b7280"/><path class="an-fumaca" d="M41 66c-6-10 8-14 4-24 10 2 16-6 26-4" fill="none" stroke="#9aa3ad" stroke-width="8" stroke-linecap="round"/>
      <path d="M96 40c0-14 22-20 30-8 8-10 28-6 28 8 12 0 14 18 0 18H98c-12 0-14-18-2-18z" fill="#8a96a6"/>
      ${[0, 1, 2, 3, 4].map(i => `<line class="an-chuva" style="animation-delay:${i * 0.25}s" x1="${106 + i * 11}" y1="62" x2="${102 + i * 11}" y2="74" stroke="#e5534b" stroke-width="3" stroke-linecap="round"/>`).join("")}
      <path d="M150 130v-22h12v-10a8 8 0 0 1 16 0v10h12v22z" fill="#e8e3da" stroke="#8a8172"/>` },
  { id: "protetor", titulo: "Protetor solar e pomada", f: "oxido", subs: ["ZnO"],
    texto: "O óxido de zinco (ZnO) é um pó branco usado em protetores solares minerais: ele reflete e absorve parte da radiação ultravioleta. Também está em pomadas contra assaduras e na fabricação da borracha.",
    eq: "", alt: "Sol mandando raios que batem numa camada branca de protetor e voltam.",
    svg: `<circle cx="52" cy="40" r="18" fill="#ffd54a" class="an-gira"/><g class="an-pisca">${[0, 1, 2].map(i => `<path d="M70 ${46 + i * 12}l60 ${30 - i * 6}" stroke="#a855f7" stroke-width="3" stroke-dasharray="6 4"/>`).join("")}</g>
      <rect x="128" y="70" width="70" height="18" rx="6" fill="#ffffff" stroke="#8aa0b8"/><text x="163" y="83" font-size="10" font-weight="800" text-anchor="middle" fill="#132032">ZnO</text><rect x="128" y="88" width="70" height="40" fill="#f3c9a8"/>` }
];

/* cartão de uma cena */
export function cenaHTML(c) {
  return `<article class="cartao cena fn-borda-${c.f}" id="cena-${c.id}">
    <svg class="cena-svg" viewBox="0 0 220 140" role="img" aria-label="${escH(c.alt)}">${c.svg}</svg>
    <h3>${escH(c.titulo)}</h3><p>${escH(c.texto)}</p>${c.eq ? `<p class="cena-eq" aria-label="Equação: ${escH(c.eq)}">${escH(c.eq)}</p>` : ""}
    <div class="cena-mols">${c.subs.map(f => `<figure class="cena-mol">${svg2D(f, { largura: 92 })}<figcaption><span class="selo fn fn-${COMPOSTOS[f].funcao}"><span aria-hidden="true">${FUNCOES[COMPOSTOS[f].funcao].simbolo}</span>${FUNCOES[COMPOSTOS[f].funcao].nome}</span> <b class="formula">${bonitaF(f)}</b>
      <button type="button" class="bt mini" data-mol3d="${f}" aria-label="Ver ${escH(COMPOSTOS[f].nome)} em 3D">🧊 3D</button></figcaption></figure>`).join("")}</div>
    <p><button type="button" class="bt mini" data-ouvir-cena="${c.id}">🔊 Ouvir</button></p></article>`;
}
export function cenasHTML(filtro) {
  const l = filtro ? CENAS.filter(c => c.f === filtro || c.subs.some(f => COMPOSTOS[f].funcao === filtro)) : CENAS;
  return `<div class="grade cenas">${l.map(cenaHTML).join("")}</div>`;
}
/* liga os botões (3D e Ouvir) dentro de el */
export function ligarCenas(el, { abrir3D, ler }) {
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-mol3d],[data-ouvir-cena]"); if (!b) return;
    if (b.dataset.mol3d) abrir3D(b.dataset.mol3d);
    else { const c = CENAS.find(x => x.id === b.dataset.ouvirCena); ler && ler(`${c.titulo}. ${c.texto} ${c.eq ? "Equação: " + c.eq.replace(/→/g, " forma ").replace(/⇌/g, " em equilíbrio com ") : ""}`); }
  });
}
