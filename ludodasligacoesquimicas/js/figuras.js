/* Ludo das Ligações Químicas · infográficos em SVG do Aprender (sem imagens externas; respeitam o tema claro, escuro e alto contraste).
   As cores vêm do CSS (.fg-*): o texto usa currentColor. Cada figura tem descrição para leitor de tela. */
export const DEFS = `<defs><marker id="fgSeta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="currentColor"/></marker></defs>`;
const svg = (vb, rot, corpo, cls = "") => `<svg viewBox="${vb}" class="fg ${cls}" role="img" aria-label="${rot}">${DEFS}${corpo}</svg>`;
const T = (x, y, t, a = "middle", c = "") => `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${t}</text>`;
const pts = (cx, cy, r, n, cls = "fg-e") => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="5" class="${cls}"/>`; }).join("");

function atomo(cx, cy, s, cam, raio = 22){
  return `<circle cx="${cx}" cy="${cy}" r="${raio - 6}" class="fg-nuc"/>${T(cx, cy + 6, s, "middle", "fg-b fg-nt")}` +
    cam.map((n, i) => `<circle cx="${cx}" cy="${cy}" r="${raio + 16 * (i + 1)}" class="fg-orb"/>${pts(cx, cy, raio + 16 * (i + 1), n, i === cam.length - 1 ? "fg-v" : "fg-e")}`).join("");
}
const F = {
  mapa: () => svg("0 0 760 336", "Mapa conceitual: os elétrons de valência levam a três tipos de ligação, iônica, covalente e metálica, cada uma com suas propriedades; as interações intermoleculares agem entre as moléculas", `
    <rect x="240" y="8" width="280" height="54" rx="10" class="fg-cx"/>${T(380, 30, "Elétrons de valência", "middle", "fg-b")}${T(380, 52, "ganhar, perder ou compartilhar")}
    ${[["Ligação iônica", "transferência de elétrons", 6, "fg-i"], ["Ligação covalente", "compartilhamento de pares", 262, "fg-c"], ["Ligação metálica", "mar de elétrons", 518, "fg-m"]].map(([a, b, x, c]) => `<path d="M380 62 L${x + 118} 108" class="fg-seta"/><rect x="${x}" y="110" width="236" height="54" rx="10" class="${c}"/>${T(x + 118, 132, a, "middle", "fg-b")}${T(x + 118, 154, b)}`).join("")}
    ${[["metal + ametal · NaCl", "cristal, fusão alta, conduz", "fundido ou em água", 6], ["ametais · H₂O, CO₂", "moléculas: Lewis, geometria", "e polaridade", 262], ["metais e ligas · Cu, aço", "conduz, brilha, é maleável", "e dúctil", 518]].map(([a, b, c, x]) => `<path d="M${x + 118} 164 V194" class="fg-seta"/><rect x="${x}" y="196" width="236" height="74" rx="10" class="fg-cx"/>${T(x + 118, 218, a, "middle", "fg-b")}${T(x + 118, 239, b)}${T(x + 118, 259, c)}`).join("")}
    <path d="M380 270 V286" class="fg-seta"/><rect x="250" y="288" width="260" height="40" rx="10" class="fg-c"/>${T(380, 313, "Interações intermoleculares", "middle", "fg-b")}`),
  atomo: () => svg("0 0 520 230", "O átomo de sódio por camadas: núcleo com 11 prótons, 2 elétrons na camada K, 8 na L e 1 na M, que é o elétron de valência", `
    ${atomo(130, 115, "Na", [2, 8, 1])}${T(130, 222, "Na: 2 · 8 · 1")}
    ${T(290, 50, "K = 2 elétrons", "start")}${T(290, 80, "L = 8 elétrons", "start")}${T(290, 110, "M = 1 elétron", "start", "fg-b")}
    ${T(290, 150, "Camada de valência: M (n = 3)", "start")}${T(290, 175, "1 elétron de valência → grupo 1", "start")}<circle cx="300" cy="200" r="6" class="fg-v"/>${T(314, 205, "elétron de valência", "start")}`),
  ions: () => svg("0 0 640 220", "O sódio passa um elétron ao cloro: o sódio vira o cátion Na mais e o cloro vira o ânion cloreto, os dois com oito elétrons na última camada", `
    ${atomo(90, 95, "Na", [2, 8, 1], 16)}${T(90, 200, "Na · 2, 8, 1")}
    <path d="M168 60 C 250 0, 330 0, 400 55" class="fg-seta fg-forte"/>${T(285, 22, "1 elétron", "middle", "fg-b")}
    ${atomo(460, 95, "Cl", [2, 8, 7], 16)}${T(460, 200, "Cl · 2, 8, 7")}
    ${T(285, 112, "Na⁺  e  Cl⁻", "middle", "fg-b fg-g")}${T(285, 138, "Na⁺: 2, 8 · Cl⁻: 2, 8, 8")}${T(285, 162, "os dois com 8")}${T(285, 182, "na última camada")}`),
  ionica: () => { let c = ""; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const na = (i + j) % 2 === 0, x = 60 + i * 62, y = 40 + j * 52; c += na ? `<circle cx="${x}" cy="${y}" r="15" class="fg-na"/>${T(x, y + 5, "Na⁺", "middle", "fg-p")}` : `<circle cx="${x}" cy="${y}" r="22" class="fg-cl"/>${T(x, y + 5, "Cl⁻", "middle", "fg-p")}`; }
    return svg("0 0 700 230", "Retículo cristalino do cloreto de sódio visto de cima: íons Na mais e Cl menos alternados; cada íon fica cercado por íons de carga oposta", c + `${T(440, 60, "Cada Na⁺ cercado por 6 Cl⁻", "start")}${T(440, 90, "(4 nesta camada,", "start")}${T(440, 112, "1 em cima e 1 embaixo)", "start")}${T(440, 150, "Fórmula: NaCl (1 : 1)", "start", "fg-b")}${T(440, 180, "Fusão: 801 °C", "start")}`); },
  metalica: () => { let c = ""; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = 70 + i * 70, y = 50 + j * 65; c += `<circle cx="${x}" cy="${y}" r="22" class="fg-cu"/>${T(x, y + 5, "Cu⁺", "middle", "fg-p")}`; }
    for (let k = 0; k < 26; k++) c += `<circle cx="${(40 + (k * 97) % 430).toFixed(0)}" cy="${(30 + (k * 53) % 175).toFixed(0)}" r="5" class="fg-v"/>`;
    return svg("0 0 700 230", "Mar de elétrons: cátions de cobre organizados em camadas e elétrons livres espalhados entre eles", c + `${T(486, 70, "cátions em camadas", "start")}<circle cx="494" cy="105" r="6" class="fg-v"/>${T(508, 110, "elétrons livres", "start")}${T(486, 150, "conduz corrente e calor;", "start")}${T(486, 172, "as camadas deslizam", "start")}${T(486, 194, "sem quebrar", "start")}`); },
  geometria: () => { const G = [["Linear", "180°", "CO₂", [[-1, 0], [1, 0]], 0], ["Trigonal plana", "120°", "BF₃", [[0, -1], [0.87, 0.5], [-0.87, 0.5]], 0], ["Tetraédrica", "109,5°", "CH₄", [[0, -1], [0.94, 0.33], [-0.47, 0.6], [-0.2, 0.25]], 0], ["Piramidal", "≈ 107°", "NH₃", [[0.94, 0.4], [-0.47, 0.75], [-0.6, 0.15]], 1], ["Angular", "≈ 104,5°", "H₂O", [[0.8, 0.6], [-0.8, 0.6]], 2]];
    return svg("0 0 700 200", "Cinco geometrias moleculares: linear de 180 graus, trigonal plana de 120, tetraédrica de 109,5, piramidal de cerca de 107 e angular de cerca de 104,5", G.map(([n, a, f, L, E], i) => { const cx = 70 + i * 140, cy = 80;
      return L.map(([x, y]) => `<line x1="${cx}" y1="${cy}" x2="${cx + x * 42}" y2="${cy + y * 42}" class="fg-lig"/><circle cx="${cx + x * 42}" cy="${cy + y * 42}" r="9" class="fg-cx2"/>`).join("") + (E ? `<ellipse cx="${cx}" cy="${cy - 30}" rx="${E > 1 ? 18 : 10}" ry="12" class="fg-par"/>` : "") + `<circle cx="${cx}" cy="${cy}" r="12" class="fg-nuc"/>${T(cx, 155, n, "middle", "fg-b")}${T(cx, 175, a + " · " + f)}`; }).join("")); },
  polaridade: () => svg("0 0 640 210", "Polaridade: no CO2 linear as duas setas de polaridade se anulam e a molécula é apolar; na água angular as setas se somam e a molécula é polar", `
    <circle cx="70" cy="80" r="20" class="fg-o"/><circle cx="160" cy="80" r="16" class="fg-nuc"/><circle cx="250" cy="80" r="20" class="fg-o"/>${T(70, 86, "O", "middle", "fg-p")}${T(160, 86, "C", "middle", "fg-p")}${T(250, 86, "O", "middle", "fg-p")}
    <path d="M150 50 H85" class="fg-seta fg-forte"/><path d="M170 50 H235" class="fg-seta fg-forte"/>${T(160, 140, "CO₂: as setas se anulam", "middle", "fg-b")}${T(160, 164, "apolar · μ = 0")}
    <circle cx="480" cy="70" r="20" class="fg-o"/>${T(480, 76, "O", "middle", "fg-p")}<circle cx="425" cy="120" r="13" class="fg-h"/><circle cx="535" cy="120" r="13" class="fg-h"/>${T(425, 125, "H", "middle", "fg-p")}${T(535, 125, "H", "middle", "fg-p")}
    <path d="M432 108 L470 82" class="fg-seta fg-forte"/><path d="M528 108 L490 82" class="fg-seta fg-forte"/><path d="M600 120 V60" class="fg-seta fg-forte"/>${T(612, 95, "μ", "start", "fg-b")}${T(480, 164, "H₂O: as setas se somam", "middle", "fg-b")}${T(480, 188, "polar · μ = 1,85 D")}`),
  intermoleculares: () => { const H2O = (x, y, r = 0) => { const a = r * Math.PI / 180, p = (dx, dy) => [x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a)], h1 = p(-26, 20), h2 = p(26, 20);
      return `<line x1="${x}" y1="${y}" x2="${h1[0]}" y2="${h1[1]}" class="fg-lig"/><line x1="${x}" y1="${y}" x2="${h2[0]}" y2="${h2[1]}" class="fg-lig"/><circle cx="${x}" cy="${y}" r="15" class="fg-o"/><circle cx="${h1[0]}" cy="${h1[1]}" r="9" class="fg-h"/><circle cx="${h2[0]}" cy="${h2[1]}" r="9" class="fg-h"/>`; };
    return svg("0 0 700 230", "Três moléculas de água: as ligações O–H dentro de cada molécula são ligações químicas; as linhas tracejadas entre moléculas são ligações de hidrogênio, interações intermoleculares", `
      ${H2O(110, 60)}${H2O(190, 150, 180)}${H2O(300, 70, -30)}<line x1="136" y1="80" x2="176" y2="132" class="fg-hb"/><line x1="216" y1="130" x2="288" y2="86" class="fg-hb"/>
      <line x1="390" y1="60" x2="430" y2="60" class="fg-lig"/>${T(440, 65, "ligação química (dentro)", "start")}<line x1="390" y1="100" x2="430" y2="100" class="fg-hb"/>${T(440, 105, "ligação de hidrogênio (entre)", "start")}
      ${T(390, 150, "Ferver rompe só as tracejadas:", "start", "fg-b")}${T(390, 174, "o vapor continua sendo H₂O.", "start")}`); },
  avancado: () => { const nv = (x, y, n, rot) => `<line x1="${x - 22}" y1="${y}" x2="${x + 22}" y2="${y}" class="fg-lig"/>${n >= 1 ? `<path d="M${x - 6} ${y - 4} v-16 l-4 6 m4 -6 l4 6" class="fg-sp"/>` : ""}${n >= 2 ? `<path d="M${x + 6} ${y - 20} v16 l-4 -6 m4 6 l4 -6" class="fg-sp"/>` : ""}${T(x, y + 18, rot)}`;
    return svg("0 0 640 290", "Diagrama de orbitais moleculares do O2 na camada 2: sigma 2s com 2, sigma estrela 2s com 2, sigma 2p com 2, pi 2p com 4 e pi estrela 2p com 2 elétrons desemparelhados; ordem de ligação 2", `
      ${nv(200, 260, 2, "σ2s")}${nv(200, 215, 2, "σ*2s")}${nv(200, 160, 2, "σ2p")}${nv(170, 115, 2, "π2p")}${nv(230, 115, 2, "")}${nv(170, 60, 1, "π*2p")}${nv(230, 60, 1, "")}${nv(200, 20, 0, "σ*2p")}
      ${T(330, 70, "π*2p: 2 elétrons desemparelhados", "start", "fg-b")}${T(330, 94, "→ O₂ é paramagnético", "start")}${T(330, 150, "Ligantes: 8 · antiligantes: 4", "start")}${T(330, 174, "Ordem = (8 − 4) ÷ 2 = 2", "start", "fg-b")}${T(330, 230, "↑ energia", "start")}`); }
};
export const figura = id => F[id] ? F[id]() : "";
