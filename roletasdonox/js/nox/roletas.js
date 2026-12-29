/* Roletas do NOX · as roletas originais, no sentido horário a partir do topo (figuras "roleta 1, 2 e 3" e ROLETAS.docx), e o desenho em vetor.
   As figuras de explosão do original foram redesenhadas, porque a origem delas não está informada. Sem DOM. */
const T = { verde: ["Pergunta simples verde", "verde", "#aede00"], vermelho: ["Pergunta simples vermelha", "vermelho", "#e8130c"], azul: ["Pergunta 2x azul", "azul", "#0062b8"], roxo: ["Pergunta 3x roxa", "roxo", "#5f00a5"], passa: ["Passa a vez", null, "#ff8cff"], gire: ["Gire novamente", null, "#f9ec56"], boom: ["BOOM", null, "#ff6a00"] };
const s = (tipo, cor) => ({ tipo, fala: T[tipo][0], baralho: T[tipo][1], cor: cor || T[tipo][2] });
export const divisao = s, corDaDivisao = t => T[t][2];
export const ROLETAS = {
  1: { id: 1, nome: "Aprendiz do NOX", sub: "Roleta 1", quem: "Substâncias simples e íons de um átomo só.", setores: [s("verde"), s("passa"), s("vermelho"), s("verde"), s("vermelho")] },
  2: { id: 2, nome: "Explorador dos Elétrons", sub: "Roleta 2", quem: "Entram as cartas azuis (2x) e o Gire novamente.", setores: [s("verde"), s("gire"), s("azul"), s("passa"), s("vermelho"), s("azul")] },
  3: { id: 3, nome: "Mestre do NOX", sub: "Roleta 3", quem: "Entram as cartas roxas (3x) e o BOOM.", setores: [s("boom", "#7a2bbf"), s("vermelho"), s("azul"), s("boom"), s("roxo"), s("gire"), s("passa"), s("verde")] },
  4: { id: 4, nome: "Roleta completa", sub: "A roleta do GDD", quem: "As oito divisões, na ordem do documento do jogo.", setores: [s("boom", "#0099f0"), s("verde"), s("passa"), s("azul"), s("boom"), s("roxo"), s("vermelho"), s("gire", "#10ad00")] }
};
/* a lista do documento "Ajustes" descreve a Roleta 3 com dois 3x e um BOOM; a figura traz um 3x e dois BOOM */
export const ROLETA3_LISTA = { ...ROLETAS[3], setores: [s("verde"), s("vermelho"), s("azul"), s("roxo"), s("passa"), s("roxo"), s("gire"), s("boom")] };

/* criadas para a versão 2.0: os níveis 4 e 5 e as temáticas. A cor diz quanto a pergunta vale; o baralho é "id:valor" (extras.js) */
const nova = (id, nome, sub, quem, cor) => ({ id, nome, sub, quem, cor, setores: [["verde", 1], ["gire"], ["azul", 2], ["passa"], ["vermelho", 1], ["roxo", 3], ["boom"], ["azul", 2]].map(([t, v]) => v ? { ...s(t), baralho: `${id}:${v}` } : s(t)) });
export const NIVEIS = [nova("redox", "Guardião da Oxirredução", "Nível 4", "Quem se oxida, quem se reduz, agentes e elétrons.", "#ff9d4d"), nova("pilha", "Cientista Eletroquímico", "Nível 5", "Pilhas, ddp, corrosão e eletrólise.", "#5cc8ff")];
export const TEMATICAS = [nova("agua", "Água e ar", "Roleta temática", "Do ozônio à água do mar.", "#7ad7f0"), nova("metais", "Metais e ferrugem", "Roleta temática", "Minérios, latas e pregos.", "#c9d3df"), nova("saude", "Saúde e corpo", "Roleta temática", "Íons do corpo e remédios.", "#ffb3c7"), nova("casa", "Cozinha e limpeza", "Roleta temática", "Sal, fermento e água sanitária.", "#ffe100"), nova("solo", "Solo e agricultura", "Roleta temática", "Calcário e fertilizantes.", "#aede00"), nova("energia", "Pilhas e energia", "Roleta temática", "Baterias e combustíveis.", "#cda6f5")];
export const TODAS_ROLETAS = { ...ROLETAS, ...Object.fromEntries([...NIVEIS, ...TEMATICAS].map(R => [R.id, R])) };
export const roletaDe = (n, variante) => n === 3 && variante === "lista" ? ROLETA3_LISTA : TODAS_ROLETAS[n];

/* inteiro sem viés entre 0 e n − 1 */
export function sortear(n){ const v = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; do globalThis.crypto.getRandomValues(v); while (v[0] >= lim); return v[0] % n; }

const P = (ang, r) => { const t = (ang - 90) * Math.PI / 180; return [r * Math.cos(t), r * Math.sin(t)]; }, F = x => x.toFixed(1);
const FONTE = `font-family="'Arial Black','Archivo','Roboto',Arial,sans-serif" font-weight="900" text-anchor="middle"`;
/* estrela de história em quadrinhos com n pontas */
const estrela = (n, a, b, sx = 1, fase = 0) => "M" + Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? b * (1 + 0.12 * Math.sin(i * 5)) : a * (1 + 0.16 * Math.cos(i * 3 + fase)), t = i * Math.PI / n; return `${F(Math.sin(t) * r * sx)} ${F(-Math.cos(t) * r)}`; }).join("L") + "Z";
const nuvem = (r = 24) => [[0, 0, 1], [-0.75, 0.2, 0.62], [0.75, 0.15, 0.66], [-0.4, -0.55, 0.62], [0.42, -0.55, 0.66], [0.1, 0.55, 0.66]].map(([x, y, k]) => `<circle cx="${F(x * r)}" cy="${F(y * r)}" r="${F(k * r)}"/>`).join("");
const letra = (t, y, fs, cor, borda = "#101010", larg = 5) => `<text y="${y}" font-size="${fs}" ${FONTE} fill="${cor}" stroke="${borda}" stroke-width="${larg}" stroke-linejoin="round" paint-order="stroke">${t}</text>`;
/* o desenho de cada divisão, de pé, com o centro em (0, 0); cabe num círculo de raio 40 */
function figura(tipo){
  const pontos = c => `<g fill="${c}" opacity=".5">${[[-33, -18], [33, -20], [-36, 6], [36, 8], [-26, 26], [28, 26], [-20, -32], [22, -33]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1.6 + (i % 3) * 0.8}"/>`).join("")}</g>`;
  const p = k => `${pontos("#ffc400")}<g fill="#fff" stroke="#101010" stroke-width="2.4">${nuvem(23)}</g><g fill="#fff">${nuvem(21.6)}</g>${letra("?", k ? 11 : 19, k ? 46 : 56, "#ffe100")}${k ? letra(k + "x", 37, 25, "#ffe100") : ""}`;
  if (tipo === "passa") return `${pontos("#a8198f")}<g fill="#fff" stroke="#101010" stroke-width="2.4">${nuvem(27)}</g><g fill="#fff">${nuvem(25.6)}</g><g fill="#101010"><text y="-3" font-size="15" ${FONTE}>PASSA</text><text y="14" font-size="15" ${FONTE}>A VEZ</text></g>`;
  if (tipo === "gire") return `<path d="${estrela(11, 41, 27)}" fill="#8f1509"/><path d="${estrela(11, 34, 23, 1, 1)}" fill="#ff9d1c"/>${letra("GIRE", -3, 17, "#ffd9ee", "#5b0d06", 4)}${letra("NOVAMENTE", 13, 11.6, "#ffd9ee", "#5b0d06", 4)}`;
  if (tipo === "boom") return `<path d="${estrela(12, 42, 26)}" fill="#e8130c"/><path d="${estrela(12, 34, 20, 1, 1)}" fill="#ffb020"/><g transform="rotate(-7)">${letra("BOOM!", 8, 22, "#7ee02a", "#101010", 5.5)}</g>`;
  return p(tipo === "azul" ? 2 : tipo === "roxo" ? 3 : 0);
}
export function miolo(R){
  const N = R.setores.length, a = 360 / N, dist = N <= 6 ? 128 : 134, esc = N === 5 ? 1.42 : N === 6 ? 1.3 : 1.08;
  // o centro da primeira divisão fica no topo, como nas figuras
  return R.setores.map((x, i) => { const [x1, y1] = P((i - 0.5) * a, 200), [x2, y2] = P((i + 0.5) * a, 200); return `<path d="M0 0L${F(x1)} ${F(y1)}A200 200 0 0 1 ${F(x2)} ${F(y2)}Z" fill="${x.cor}" stroke="#ececec" stroke-width="4"/><g transform="rotate(${F(i * a)}) translate(0 ${-dist}) scale(${esc})">${figura(x.tipo)}</g>`; }).join("");
}
export const roletaSVG = (R, { eixo = true, attrs = 'aria-hidden="true"' } = {}) => `<svg class="roda-svg" xmlns="http://www.w3.org/2000/svg" viewBox="-206 -206 412 412" ${attrs}><g class="disco"><circle r="203" fill="#101a3a"/>${miolo(R)}</g>${eixo ? `<circle r="21" fill="#f9ec56" stroke="#101010" stroke-width="4"/><text y="8" font-size="22" ${FONTE} fill="#101010">e⁻</text>` : ""}</svg>`;
