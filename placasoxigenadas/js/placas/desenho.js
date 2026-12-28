/* PlacasLab 3D · as placas do jogo, redesenhadas em vetor (SVG) a partir das imagens "Placas das Funções Oxigenadas".
   As letras são traços desenhados aqui (alfabeto octogonal condensado, como o das placas): o arquivo baixado fica igual em
   qualquer computador, sem depender de fonte instalada. Sem DOM. */
export const TINTA = "#111111";
export const COR = { aldeido: "#00AEEF", acido: "#ED3237", cetona: "#FFF212", fenol: "#00A859", ester: "#F58884", alcool: "#F58634", eter: "#A06080", sal: "#58A595", enol: "#8C7300",
  carbono: "#ED3237", infixo: "#FFF212", prefixo: "#00A859", final: "#00AEEF", vazia: "#BDBFC1" };

/* cada letra numa grade de 8 de altura; o número é a largura */
const G = {
  A: [4, "M0 8V1L1 0H3L4 1V8M0 4.6H4"], B: [4, "M0 0V8H3L4 7V5L3 4H0M3 4L4 3V1L3 0H0"], C: [4, "M4 2.2V1L3 0H1L0 1V7L1 8H3L4 7V5.8"], D: [4, "M0 0V8H3L4 7V1L3 0H0"],
  E: [3.6, "M3.6 0H0V8H3.6M0 4H3"], F: [3.6, "M3.6 0H0V8M0 4H3"], G: [4, "M4 2.2V1L3 0H1L0 1V7L1 8H3L4 7V4.5H2.4"], H: [4, "M0 0V8M4 0V8M0 4H4"], I: [0, "M0 0V8"],
  J: [3.6, "M3.6 0V7L2.6 8H1L0 7V5.8"], K: [4, "M0 0V8M4 0V2L2 4H0M2 4L4 6V8"], L: [3.4, "M0 0V8H3.4"], M: [5.4, "M0 8V0L2.7 3.4L5.4 0V8"], N: [4.2, "M0 8V0L4.2 8V0"],
  O: [4, "M1 0H3L4 1V7L3 8H1L0 7V1L1 0H2"], P: [4, "M0 8V0H3L4 1V3.6L3 4.6H0"], Q: [4, "M1 0H3L4 1V7L3 8H1L0 7V1L1 0H2M2.4 5.8L4.2 8.4"], R: [4, "M0 8V0H3L4 1V3.4L3 4.4H0M2 4.4L4 6.4V8"],
  S: [4, "M4 2V1L3 0H1L0 1V3L1 4H3L4 5V7L3 8H1L0 7V6"], T: [4, "M0 0H4M2 0V8"], U: [4, "M0 0V7L1 8H3L4 7V0"], V: [4, "M0 0V5L2 8L4 5V0"], X: [4, "M0 0V2L4 6V8M4 0V2L0 6V8"], Z: [4, "M0 0H4V2L0 6V8H4"],
  0: [4, "M1 0H3L4 1V7L3 8H1L0 7V1L1 0H2"], 1: [1.7, "M0 1.7L1.7 0V8"], 2: [4, "M0 2V1L1 0H3L4 1V3L0 6.4V8H4"], 3: [4, "M0 2V1L1 0H3L4 1V3L3 4H1.4M3 4L4 5V7L3 8H1L0 7V6"], 4: [4, "M0 0V4L.8 4.8H4M4 0V8"],
  5: [4, "M4 0H0V3.6H3L4 4.6V7L3 8H1L0 7V6"], 6: [4, "M4 2V1L3 0H1L0 1V7L1 8H3L4 7V4.8L3 3.8H0"], 7: [4, "M0 0H4V2L2 5V8"], 8: [4, "M1 4L0 3V1L1 0H3L4 1V3L3 4H1L0 5V7L1 8H3L4 7V5L3 4"], 9: [4, "M0 6V7L1 8H3L4 7V1L3 0H1L0 1V3.2L1 4.2H4"],
  "+": [3, "M0 4H3M1.5 2.5V5.5"], "-": [2.4, "M0 4H2.4"], "'": [0.3, "M.3 0L0 2"], "=": [3.2, "M0 3H3.2M0 5H3.2"], ":": [0, "M0 2.2V2.9M0 5.8V6.5"], ".": [0, "M0 7.4V8"], "º": [1.6, "M.2 0H1.4V1.8H.2V0M0 3.2H1.6"], "/": [2.6, "M0 8L2.6 0"], "_": [4, "M0 8H4"], " ": [1.8, ""]
};
const AC = { "Á": ["A", "M1.6 -1.3L2.8 -2.6"], "É": ["E", "M1.4 -1.3L2.6 -2.6"], "Ê": ["E", "M.6 -1.2L1.8 -2.4L3 -1.2"], "Í": ["I", "M-.3 -1.3L.9 -2.6"], "Ó": ["O", "M1.6 -1.3L2.8 -2.6"], "Õ": ["O", "M.4 -1.3L1.4 -2.2L2.6 -1.4L3.6 -2.3"], "Â": ["A", "M.8 -1.2L2 -2.4L3.2 -1.2"], "Ô": ["O", "M.8 -1.2L2 -2.4L3.2 -1.2"], "Ã": ["A", "M.4 -1.3L1.4 -2.2L2.6 -1.4L3.6 -2.3"], "Ú": ["U", "M1.6 -1.3L2.8 -2.6"], "Ç": ["C", "M2 8V9.8H1.2"] };
Object.entries(AC).forEach(([k, [b, d]]) => { G[k] = [G[b][0], G[b][1] + d]; });

const f1 = x => +x.toFixed(2);
/* transforma o caminho da letra (M, L, H, V) para o lugar e o tamanho pedidos */
const mover = (d, X, Y, kx, ky) => d.replace(/([MLHV])([^MLHV]*)/g, (_, c, n) => { const v = (n.match(/-?\d*\.?\d+/g) || []).map(Number); return c === "H" ? `H${f1(X + v[0] * kx)}` : c === "V" ? `V${f1(Y + v[0] * ky)}` : `${c}${f1(X + v[0] * kx)} ${f1(Y + v[1] * ky)}`; });
/* texto centrado em x; y = alto da letra; h = altura; larg = largura máxima (aperta e, se preciso, diminui) */
export function texto(t, x, y, h, { larg = Infinity, cor = TINTA, peso = 0.17, anc = "meio", kx = 0.92, min = 0.6 } = {}){
  const L = [...t.toUpperCase()]; let k = kx, tr = 0;
  const medir = () => { const u = h / 8; tr = h * peso; let w = 0; L.forEach((c, i) => { w += (G[c] || G["-"])[0] * u * k + (i ? tr + u * 0.95 : 0); }); return w + tr; };
  let w = medir(); while (w > larg && k > min) { k -= 0.02; w = medir(); } const y0 = y + h / 2; while (w > larg && h > 2) { h *= 0.97; w = medir(); } if (y0 !== y + h / 2) y = y0 - h / 2;
  let X = (anc === "meio" ? x - w / 2 : anc === "fim" ? x - w : x) + tr / 2, d = ""; const u = h / 8;
  L.forEach(c => { const g = G[c] || G["-"]; d += mover(g[1], X, y, u * k, u); X += g[0] * u * k + tr + u * 0.95; });
  return `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${f1(tr)}" stroke-linejoin="bevel" stroke-linecap="square"/>`;
}

/* ---------- a placa: hexágono regular de raio 100, centro em 0,0 ---------- */
const HEX = r => [0, 1, 2, 3, 4, 5].map(k => `${f1(r * Math.sin(k * Math.PI / 3))},${f1(-r * Math.cos(k * Math.PI / 3))}`).join(" ");
const orbital = `<g fill="none" stroke="#fff" stroke-width="1.7"><ellipse rx="68" ry="19"/><ellipse rx="68" ry="19" transform="rotate(62)"/><ellipse rx="68" ry="19" transform="rotate(-62)"/></g><g fill="#fff"><circle cx="-52" cy="-12.3" r="3.6"/><circle cx="36" cy="-43" r="3.6"/><circle cx="15" cy="57" r="3.6"/><circle cx="-4.6" cy="3" r="5.4"/><circle cx="4.6" cy="3" r="5.4"/><circle cx="0" cy="-5" r="5.4"/></g>`;
/* largura livre dentro do hexágono na faixa y..y+h */
const vao = (y, h) => 2 * Math.min(82, (96 - Math.max(Math.abs(y), Math.abs(y + h))) * 1.732) - 8;
const T = (t, y, h, op = {}) => texto(t, 0, y, h, { larg: vao(y, h), ...op });
/* rótulo de átomo centrado em (x, y) */
const at = (t, x, y, h = 24) => texto(t, x, y - h / 2, h, { peso: 0.14 });
const lig = (x1, y1, x2, y2, n = 1) => { const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L * 3.2, ny = (x2 - x1) / L * 3.2; return (n === 1 ? [0] : [-1, 1]).map(s => `<path d="M${f1(x1 + nx * s)} ${f1(y1 + ny * s)}L${f1(x2 + nx * s)} ${f1(y2 + ny * s)}" stroke="${TINTA}" stroke-width="3.2"/>`).join(""); };
const nome = (...l) => l.length === 1 ? T(l[0], 47, 19) : T(l[0], 27, 13) + T(l[1], 46, 14);
const M_MAIS = texto("+", 68, -15, 12, { peso: 0.2 }), O_MENOS = texto("-", 38, -17, 12, { peso: 0.2 });
const ESTR = {
  aldeido: at("C", 0, -26) + at("H", -48, -44) + at("O", 48, -44) + at("R", 0, 18) + lig(-37, -40, -13, -31) + lig(13, -31, 36, -40, 2) + lig(0, -9, 0, 1) + nome("ALDEÍDOS"),
  acido: at("C", 0, -20) + at("O", 0, -66) + at("R", -46, 0) + at("OH", 50, 0) + lig(0, -51, 0, -35, 2) + lig(-12, -14, -33, -5) + lig(12, -14, 31, -5) + nome("ÁCIDOS", "CARBOXÍLICOS"),
  cetona: at("C", 0, -12) + at("R", -54, -12) + at("O", 32, -56) + at("R'", 44, 22) + lig(-41, -12, -13, -12) + lig(9, -28, 21, -43, 2) + lig(11, -1, 29, 14) + nome("CETONAS"),
  fenol: `<polygon points="${HEX(34)}" transform="translate(0 6)" fill="none" stroke="${TINTA}" stroke-width="3.6"/><circle cy="6" r="21" fill="none" stroke="${TINTA}" stroke-width="3"/>` + lig(0, -28, 0, -44) + at("OH", 0, -60) + nome("FENOL"),
  ester: at("C", 0, -20) + at("O", 0, -66) + at("R", -44, 8) + at("OR'", 50, 8) + lig(0, -51, 0, -35, 2) + lig(-12, -12, -32, 0) + lig(12, -12, 26, -3) + nome("ÉSTER"),
  alcool: at("R", -46, -8, 38) + at("OH", 36, -8, 38) + lig(-26, -8, 0, -8) + nome("ÁLCOOL"),
  eter: at("O", 0, -28, 26) + `<circle cy="-28" r="22" fill="none" stroke="${TINTA}" stroke-width="3.4"/>` + at("R", -50, 10, 28) + at("R'", 54, 10, 28) + lig(-19, -15, -37, 0) + lig(19, -15, 38, 0) + nome("ÉTER"),
  sal: at("C", -8, -20) + at("O", -8, -66) + at("R", -54, 0) + at("O", 26, 1) + at("M", 54, 2, 21) + O_MENOS + M_MAIS + lig(-8, -51, -8, -35, 2) + lig(-20, -14, -41, -5) + lig(4, -14, 15, -7) + nome("SAL DO ÁCIDO", "CARBOXÍLICO"),
  enol: at("R", -62, -8, 30) + at("C", -14, -8, 30) + at("OH", 48, -8, 30) + lig(-48, -8, -28, -8, 2) + lig(0, -8, 18, -8) + nome("ENOL")
};
const grande = t => { const h = t.length > 3 ? 62 : 72; return T(t, -h / 2, h, { larg: 146, peso: 0.2, min: 0.5 }); };
const FIM = {
  ol: T("PREFIXO + INFIXO", -48, 15) + T("OL", -20, 62, { peso: 0.2 }), "ol-en": T("PREFIXO + EN", -48, 15) + T("OL", -20, 62, { peso: 0.2 }),
  hidroxi: T("RADICAL", -44, 17) + T("HIDROXI-", -13, 27) + T("BENZENO", 26, 27),
  oico: T("RADICAL + ÁCIDO +", -44, 13) + T("PREFIXO + INFIXO", -20, 13) + T("ÓICO", 18, 42, { peso: 0.2 }),
  al: T("PREFIXO + INFIXO", -48, 15) + T("AL", -20, 62, { peso: 0.2 }), ona: T("PREFIXO + INFIXO", -48, 15) + T("ONA", -20, 58, { peso: 0.2 }),
  oxi: T("PREFIXO +", -52, 15) + T("OXI", -24, 46, { peso: 0.2 }) + T("PREFIXO + INFIXO + O", 36, 14),
  oato: T("PREFIXO + INFIXO", -52, 14) + T("OATO", -28, 34, { peso: 0.19 }) + T("DE + PREFIXO +", 18, 14) + T("ILA", 42, 28, { peso: 0.19 }),
  metal: T("PREFIXO + INFIXO", -52, 14) + T("OATO", -28, 34, { peso: 0.19 }) + T("DE + PREFIXO +", 18, 14) + T("METAL", 42, 24, { peso: 0.19 })
};

/* ---------- a lista: na ordem das oito folhas do kit (a última linha são as três placas em branco) ---------- */
const N = ["MET", "ET", "PROP", "BUT", "PENT", "HEX", "HEPT", "OCT", "NON", "DEC", "UNDEC", "DODEC"];
const fn = (f, t, x) => ({ id: "f-" + f, tipo: "funcao", f, t, x }), c = n => ({ id: "c-" + n, tipo: "carbono", n, t: n + "C" }), pf = i => ({ id: "p-" + N[i].toLowerCase(), tipo: "prefixo", n: i + 1, t: N[i] }), inf = (t, x) => ({ id: "i-" + t.toLowerCase(), tipo: "infixo", t, x }), fim = (k, f, t, x) => ({ id: "t-" + k, tipo: "final", k, f, t, x }), vaz = n => ({ id: "v-" + n, tipo: "vazia", t: "Em branco" });
export const PLACAS = [
  fn("aldeido", "Aldeídos", "O carbono faz uma ligação dupla com o oxigênio e tem um H: fica sempre na ponta da cadeia."), fn("acido", "Ácidos carboxílicos", "No mesmo carbono, um C=O e um –OH. Esse carbono é o número 1 da cadeia."),
  fn("cetona", "Cetonas", "O C=O fica entre dois carbonos, no meio da cadeia."), fn("fenol", "Fenol", "O –OH está ligado direto ao anel aromático."),
  fn("ester", "Éster", "Parece um ácido em que o H do –OH virou uma cadeia de carbonos (R′)."), fn("alcool", "Álcool", "O –OH está ligado a um carbono que só faz ligações simples."),
  fn("eter", "Éter", "O oxigênio fica entre duas cadeias de carbono, R e R′."), fn("sal", "Sal do ácido carboxílico", "O H do ácido foi trocado por um metal (M), como o sódio. É um composto iônico: por isso as cargas."),
  c(1), fn("enol", "Enol", "O –OH está num carbono que faz ligação dupla com outro carbono (C=C–OH)."), c(2), c(3), c(4), c(5), c(6), c(7), c(8), c(9), c(10),
  inf("AN", "Só ligações simples entre os carbonos."), inf("EN", "Uma ligação dupla entre carbonos."), inf("IN", "Uma ligação tripla entre carbonos."), inf("DIEN", "Duas ligações duplas entre carbonos."), inf("DIIN", "Duas ligações triplas entre carbonos."),
  fim("ol", "alcool", "…OL", "Terminação do álcool. Exemplo: ET + AN + OL = etanol."), fim("ol-en", "enol", "…EN + OL", "Terminação do enol: o infixo é sempre EN. Exemplo: ET + EN + OL = etenol."),
  fim("hidroxi", "fenol", "HIDROXI-BENZENO", "Nome do fenol pela placa: o radical, se houver, e hidroxibenzeno. A IUPAC aceita “fenol” como nome principal."), fim("oico", "acido", "…ÓICO", "Terminação do ácido. A palavra “ácido” vem na frente do nome. Exemplo: ácido BUT + AN + OICO = ácido butanoico (hoje, sem acento)."),
  fim("al", "aldeido", "…AL", "Terminação do aldeído. Exemplo: ET + AN + AL = etanal."), fim("oxi", "eter", "OXI", "No éter, o lado menor ganha OXI e o maior termina em O. Exemplo: ET + OXI + ET + AN + O = etoxietano."),
  fim("oato", "ester", "…OATO DE …ILA", "No éster, o lado do C=O ganha OATO, e o lado do oxigênio, ILA. Exemplo: ET + AN + OATO DE ET + ILA = etanoato de etila."), fim("ona", "cetona", "…ONA", "Terminação da cetona. Exemplo: BUT + AN + ONA = butanona."),
  fim("metal", "sal", "…OATO DE METAL", "No sal, o ácido vira OATO e o nome termina com o metal. Exemplo: 3-metil + BUT + AN + OATO de potássio."), vaz(1), vaz(2), vaz(3),
  ...N.map((_, i) => pf(i))
];
export const placaPorId = id => PLACAS.find(p => p.id === id);
export const TIPOS = { funcao: ["Funções", "Reconheça o grupo funcional na estrutura."], carbono: ["Carbonos", "Conte os carbonos da cadeia principal."], prefixo: ["Prefixos", "O número de carbonos vira a primeira parte do nome."], infixo: ["Infixos", "O tipo de ligação entre os carbonos vira o meio do nome."], final: ["Terminações", "A função decide como o nome termina."] };
export const corDa = (p, op = {}) => op.cor || (p.tipo === "funcao" ? COR[p.f] : COR[p.tipo]);
/* o que a placa mostra, dito em palavras (leitor de tela) */
export const rotulo = p => ({ funcao: `Placa da função ${p.t}`, carbono: `Placa ${p.n} ${p.n > 1 ? "carbonos" : "carbono"}`, prefixo: `Placa do prefixo ${p.t}`, infixo: `Placa do infixo ${p.t}`, final: `Placa da terminação ${p.t}`, vazia: "Placa em branco" })[p.tipo];

/* desenho sem a tag <svg>: hexágono de raio 100 no centro 0,0 */
export function miolo(p, op = {}){
  const d = p.tipo === "funcao" ? ESTR[p.f] : p.tipo === "final" ? FIM[p.k] : p.tipo === "vazia" ? "" : p.svg || grande(p.t);
  return `<polygon points="${HEX(97)}" fill="${corDa(p, op)}" stroke="${TINTA}" stroke-width="5"/>${orbital}${d}`;
}
export const placaSVG = (p, classe = "", op = {}) => `<svg class="placa ${classe}" viewBox="-88 -101 176 202" role="img" aria-label="${rotulo(p)}">${miolo(p, op)}</svg>`;
/* placa do grupo (A a J): hexágono na cor do grupo */
export const GRUPOS_JOGO = [["A", "#E0332B"], ["B", "#FFC000"], ["C", "#00B050"], ["D", "#2F8FD8"], ["E", "#FFF212"], ["F", "#9B5FC4"], ["G", "#C09000"], ["H", "#A8602F"], ["I", "#1A1A1A"], ["J", "#FF5FAE"]];
export const mioloGrupo = ([l, cor]) => { const b = l === "I" ? "#FFFFFF" : TINTA; return `<polygon points="${HEX(97)}" fill="${cor}" stroke="${l === "I" ? "#666" : TINTA}" stroke-width="5"/>${orbital}${T("GRUPO", -56, 20, { cor: b })}${T(l, -24, 76, { cor: b, peso: 0.2 })}`; };
