/* RadioLab 3D · verso novo das cartas digitais (decisão D4, aprovada em 31/12/2026).
   Sem o trevo de risco radiológico: o desenho é uma escada de decaimentos sobre um pedaço da carta de nuclídeos,
   do alto à direita (núcleo pesado e instável) até embaixo à esquerda (estável). O verso original, com o trevo,
   fica só no registro histórico da galeria. */
export function verso({ largura = 180 } = {}){
  const quad = [];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) if (j - i > -3 && j - i < 5) quad.push(`<rect x="${20 + j * 18}" y="${300 - (20 + i * 30) - 26}" width="16" height="16" rx="3" fill="#1b3a5a"/>`);
  /* α: dois para baixo e dois para a esquerda; β⁻: um para cima e um para a esquerda (como no diagrama N × Z) */
  const passos = ["a", "b", "b", "a", "a", "b", "a"], pts = [[214, 44]];
  for (const p of passos) { const [x, y] = pts[pts.length - 1]; pts.push(p === "a" ? [x - 36, y + 42] : [x - 18, y - 6]); }
  const linhas = passos.map((p, k) => { const [a, b] = [pts[k], pts[k + 1]]; return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${p === "a" ? "#EF4444" : "#00A9E0"}" stroke-width="4" stroke-linecap="round"${p === "b" ? ' stroke-dasharray="1 7"' : ""}/>`; }).join("");
  const bolas = pts.map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="${k === pts.length - 1 ? 9 : 6}" fill="${k === pts.length - 1 ? "#10B981" : "#fff"}" stroke="#10253B" stroke-width="2"/>`).join("");
  return `<svg viewBox="0 0 252 352" width="${largura}" role="img" aria-label="Verso das cartas do RadioLab 3D: uma escada de decaimentos α e β⁻ sobre a carta de nuclídeos, terminando num núcleo estável verde, com o nome Partículas Radioativas">
    <rect width="252" height="352" rx="18" fill="#10253B"/><rect x="8" y="8" width="236" height="336" rx="13" fill="none" stroke="#00A9E0" stroke-width="2"/>
    <g opacity=".9">${quad.join("")}</g>
    <g transform="translate(0 46)">${linhas}${bolas}</g>
    <text x="126" y="292" text-anchor="middle" fill="#fff" font-family="Archivo,sans-serif" font-weight="800" font-size="26">RadioLab <tspan fill="#00A9E0">3D</tspan></text>
    <text x="126" y="318" text-anchor="middle" fill="#cfe0ef" font-family="Archivo,sans-serif" font-weight="600" font-size="14" letter-spacing="1.5">PARTÍCULAS RADIOATIVAS</text>
    <g transform="translate(26 30)" font-family="Archivo,sans-serif" font-weight="700" font-size="13"><circle r="9" fill="#EF4444"/><text x="15" y="5" fill="#fff">α</text><circle cy="24" r="9" fill="#00A9E0"/><text x="15" y="29" fill="#fff">β⁻</text><circle cy="48" r="9" fill="#FACC15"/><text x="15" y="53" fill="#fff">γ</text></g>
  </svg>`;
}
