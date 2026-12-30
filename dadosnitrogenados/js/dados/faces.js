/* =========================================================
   NitrogenoDados 3D · as faces dos seis dados, redesenhadas em vetor a partir das planificações originais
   (Dado - 01.jpg a Dado - 06.jpg). O mesmo desenho serve ao dado em 3D (canvas) e à planificação (SVG).
   Valores, cores e a posição de cada face são os do material. Duas mudanças: a letra é escura nas cores claras e
   branca nas escuras, para dar leitura; e o nitro aparece com as cargas (N⁺ e O⁻) no lugar da seta da ligação dativa.
   ========================================================= */
const VERDE_AGUA = "#5effce", AMARELO = "#eeff36", LIMAO = "#95ff29", LARANJA = "#ff6412", VERDE = "#4cff00", VERMELHO = "#e3000b", AZUL = "#002fff", ANIL = "#4149d6";
/* desenho numa face de 100 × 100: ["t", x, y, tamanho, texto, giro?] · ["l", x1, y1, x2, y2] · ["p", pontos, cor] */
const SETAS = [["p", "50 3 67 22 59 22 59 41 78 41 78 33 97 50 78 67 78 59 59 59 59 78 67 78 50 97 33 78 41 78 41 59 22 59 22 67 3 50 22 33 22 41 41 41 41 22 33 22", "#fff"], ["t", 50, 50, 17, "Escolha", 0, "#c40000"]];
const ESC = { r: "Escolha", escolha: true, fala: "Escolha: você decide", cor: "#0b0b0b", des: SETAS };
const f = (r, v, fala, cor, des) => ({ r, v, fala, cor, des: des || [["t", 50, 52, r.length > 2 ? 24 : r.length > 1 ? 50 : 72, r]] });
const n = (k, cor) => f(String(k), k, "face " + k, cor);
const c = k => f(k + "C", k, k + (k > 1 ? " carbonos" : " carbono"), LIMAO);
const I = { an: f("an", "an", "an, ligação simples", LARANJA), en: f("en", "en", "en, ligação dupla", VERDE), in: f("in", "in", "in, ligação tripla", VERDE_AGUA) };
const rad = (k, cor) => { const t = k + (k > 1 ? " Radicais" : " Radical"); return f(t, k, t.toLowerCase(), cor, [["t", 50, 50, 21, t, -45]]); };
const FN = {
  amina: f("Aminas", "amina", "Aminas", ANIL, [["t", 15, 14, 10, "R"], ["l", 20, 16, 28, 21], ["t", 37, 24, 10, "NH"], ["l", 20, 33, 28, 28], ["t", 14, 36, 10, "R′"], ["t", 63, 24, 9, "R"], ["l", 69, 26, 82, 35], ["t", 63, 38, 9, "R′"], ["l", 70, 38, 82, 38], ["t", 88, 38, 10, "N"], ["t", 63, 52, 9, "R″"], ["l", 70, 49, 82, 41], ["t", 14, 60, 10, "R"], ["l", 20, 60, 32, 60], ["t", 43, 60, 10, "NH₂"], ["t", 50, 84, 20, "Aminas"]]),
  amida: f("Amidas", "amida", "Amidas", ANIL, [["t", 14, 38, 14, "R"], ["l", 22, 38, 36, 38], ["t", 44, 38, 14, "C"], ["l", 51, 30, 65, 21], ["l", 53, 34, 67, 25], ["t", 76, 19, 14, "O"], ["l", 52, 44, 63, 53], ["t", 78, 59, 14, "NH₂"], ["t", 50, 84, 20, "Amidas"]]),
  nitro: f("Nitrocompostos", "nitro", "Nitrocompostos", ANIL, [["t", 14, 38, 14, "R"], ["l", 22, 38, 36, 38], ["t", 45, 38, 14, "N⁺"], ["l", 53, 30, 67, 21], ["l", 55, 34, 69, 25], ["t", 78, 19, 14, "O"], ["l", 53, 45, 66, 54], ["t", 78, 59, 14, "O⁻"], ["t", 50, 84, 11.4, "Nitrocompostos"]]),
  nitrila: f("Nitrilas", "nitrila", "Nitrilas", ANIL, [["t", 13, 38, 14, "R"], ["l", 21, 38, 36, 38], ["t", 45, 38, 14, "C"], ["l", 54, 33, 74, 33], ["l", 54, 38, 74, 38], ["l", 54, 43, 74, 43], ["t", 84, 38, 14, "N"], ["t", 50, 84, 20, "Nitrilas"]])
};
/* faces na ordem: frente, direita, trás, esquerda, cima, baixo */
export const DADOS = {
  d01: { id: "d01", titulo: "Dado 01", nome: "Dado indicador", pergunta: "Qual dado você joga depois?", cor: VERDE_AGUA, faces: [n(2, AMARELO), n(1, VERDE_AGUA), n(2, AMARELO), n(1, VERDE_AGUA), n(1, VERDE_AGUA), n(2, AMARELO)] },
  d02: { id: "d02", titulo: "Dado 02", nome: "Carbonos de 1 a 4", pergunta: "Quantos carbonos?", cor: LIMAO, faces: [c(2), c(3), c(4), c(1), ESC, ESC], opcoes: [1, 2, 3, 4].map(c) },
  d03: { id: "d03", titulo: "Dado 03", nome: "Carbonos de 5 a 8", pergunta: "Quantos carbonos?", cor: LIMAO, faces: [c(6), c(7), c(8), c(5), ESC, ESC], opcoes: [5, 6, 7, 8].map(c) },
  d04: { id: "d04", titulo: "Dado 04", nome: "Tipo de ligação", pergunta: "Que ligação entre os carbonos?", cor: LARANJA, faces: [I.en, I.in, I.en, I.an, I.in, I.an] },
  d05: { id: "d05", titulo: "Dado 05", nome: "Número de radicais", pergunta: "Quantos radicais?", cor: AZUL, faces: [rad(2, AZUL), rad(3, AMARELO), rad(2, AZUL), rad(1, VERMELHO), rad(3, AMARELO), rad(1, VERMELHO)] },
  d06: { id: "d06", titulo: "Dado 06", nome: "Função nitrogenada", pergunta: "Qual função nitrogenada?", cor: ANIL, faces: [FN.amida, FN.nitro, FN.nitrila, FN.amina, ESC, ESC], opcoes: [FN.amina, FN.amida, FN.nitrila, FN.nitro] }
};
export const ORDEM = ["d01", "d02", "d03", "d04", "d05", "d06"];

/* letra branca só nas cores escuras do material */
export const tinta = cor => [AZUL, ANIL, VERMELHO, "#0b0b0b"].includes(cor) ? "#fff" : "#111";
const FONTE = "Archivo, system-ui, sans-serif";
/* pinta a face no canvas do dado 3D (chamada pela mesa) */
function desenhar(x, T, face) {
  const e = T / 100, m = 14, k = (100 - 2 * m) / 100, X = v => (m + v * k) * e;   // margem: os cantos do dado são arredondados
  x.lineCap = "round"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = face.cor; x.fillRect(0, 0, T, T);
  for (const d of face.des) {
    x.fillStyle = x.strokeStyle = tinta(face.cor);
    if (d[0] === "l") { x.lineWidth = 1.7 * k * e; x.beginPath(); x.moveTo(X(d[1]), X(d[2])); x.lineTo(X(d[3]), X(d[4])); x.stroke(); }
    if (d[0] === "p") { const p = d[1].split(" ").map(Number); x.fillStyle = d[2]; x.beginPath(); for (let i = 0; i < p.length; i += 2) x[i ? "lineTo" : "moveTo"](X(p[i]), X(p[i + 1])); x.closePath(); x.fill(); }
    if (d[0] === "t") { x.save(); x.translate(X(d[1]), X(d[2])); x.rotate((d[5] || 0) * Math.PI / 180); if (d[6]) x.fillStyle = d[6]; x.font = `800 ${d[3] * k * e}px ${FONTE}`; x.fillText(d[4], 0, 0); x.restore(); }
  }
  if (face.r === "Escolha") return;
  x.strokeStyle = tinta(face.cor) === "#fff" ? "rgba(255,255,255,.55)" : "rgba(0,0,0,.28)"; x.lineWidth = 7; x.beginPath(); x.roundRect(48, 48, T - 96, T - 96, 56); x.stroke();
}
Object.values(DADOS).forEach(d => { d.desenhar = desenhar; });
/* o mesmo desenho em SVG, num quadrado de lado L com o canto em (X, Y) */
export function faceSVG(face, X = 0, Y = 0, L = 100) {
  const c = tinta(face.cor);
  return `<g transform="translate(${X} ${Y}) scale(${L / 100})"><rect width="100" height="100" fill="${face.cor}" stroke="#111" stroke-width=".9"/>${face.des.map(d =>
    d[0] === "l" ? `<path d="M${d[1]} ${d[2]}L${d[3]} ${d[4]}" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>`
    : d[0] === "p" ? `<polygon points="${d[1]}" fill="${d[2]}"/>`
    : `<text transform="translate(${d[1]} ${d[2]}) rotate(${d[5] || 0})" text-anchor="middle" dominant-baseline="central" font-family="Archivo,Arial,sans-serif" font-weight="800" font-size="${d[3]}" fill="${d[6] || c}">${d[4]}</text>`).join("")}</g>`;
}
