/* Mascotes do GEPTEC · os personagens. Cada jogo tem o seu, com um corpo ligado ao conteúdo.
   O rosto, os braços e os pés são iguais em todos: é o que faz deles uma turma só.
   Personagem novo: uma entrada em QUEM, com nome, descrição e a função que monta o corpo. */
import * as THREE from "../geometriamolecular/vendor/three/three.module.min.js";
export { THREE };

export const mat = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.38, metalness: 0.05, ...x });
const bola = (r, m, s = 28) => new THREE.Mesh(new THREE.SphereGeometry(r, s, Math.round(s * 0.7)), m), PRETO = () => mat(0x10161a, { roughness: 0.2 }), BRANCO = () => mat(0xffffff, { roughness: 0.25 });
const poe = (m, x, y, z) => { m.position.set(x, y, z); return m; }, cil = (a, b, h, m, s = 40) => new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, s), m), aro = (r, t, m, arco) => new THREE.Mesh(new THREE.TorusGeometry(r, t, 14, 48, arco), m);
const vidro = (c, o = 0.32) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
/* caixa de cantos arredondados: cada vértice é puxado para a esfera do canto mais próximo */
function caixa(x, y, z, r, m, seg = 10){
  const g = new THREE.BoxGeometry(x, y, z, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), H = [x, y, z].map(k => k / 2 - r), lim = (a, h) => Math.max(-h, Math.min(h, a));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(lim(v.x, H[0]), lim(v.y, H[1]), lim(v.z, H[2])); v.sub(c); if (v.lengthSq() > 0) v.setLength(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return new THREE.Mesh(g, m);
}
/* um sinal curto (+, −, O) desenhado em uma placa */
function sinal(t, cor, lado, tam = 190){
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = cor; x.font = `900 ${tam}px Arial, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, 128, 138);
  const k = new THREE.CanvasTexture(c); k.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), new THREE.MeshBasicMaterial({ map: k, transparent: true, depthWrite: false }));
}
/* rosto e membros. z: onde fica a frente do corpo; curvo: raio do corpo redondo, para o rosto acompanhar a curva */
function montar(corpo, { z = 0.9, olhoY = 0.25, olhoX = 0.36, olhoR = 0.24, bocaY = -0.28, bocaCor, braco = [0.95, 0], perna = [0.42, -0.9], mao = 0xf2f5f7, maoD, pe = 0x2b3136, curvo = 0, face = 0.62 } = {}){
  const g = new THREE.Group(), frente = (x, y, d = 0) => curvo ? Math.sqrt(Math.max(0.04, curvo * curvo - x * x - y * y)) + d : z + d;
  const olhos = [-1, 1].map(s => { const o = new THREE.Group(), p = bola(olhoR * 0.55, PRETO()), l = bola(olhoR * 0.17, BRANCO(), 12); p.position.z = olhoR * 0.62; l.position.set(olhoR * 0.2, olhoR * 0.26, olhoR * 1.12); o.add(bola(olhoR, BRANCO()), p, l); poe(o, olhoX * s, olhoY, frente(olhoX, olhoY, -0.04)); corpo.add(o); return o; });
  const boca = aro(0.2, 0.038, bocaCor === undefined ? PRETO() : mat(bocaCor), Math.PI); boca.rotation.z = Math.PI; poe(boca, 0, bocaY, frente(0, bocaY, 0.02)); corpo.add(boca);
  [-1, 1].forEach(s => { const b = bola(0.11, mat(0xe9776f, { transparent: true, opacity: 0.75 })); b.scale.z = 0.35; poe(b, face * s, bocaY + 0.1, frente(face, bocaY + 0.1, 0)); corpo.add(b); });
  const membro = (x, y, ang, comp, r, cor) => { const j = new THREE.Group(), c = cil(0.095, 0.095, comp, mat(0xaab6be), 14), m = bola(r, mat(cor)); c.position.y = -comp / 2; m.position.y = -comp - r * 0.6; j.add(c, m); j.position.set(x, y, 0); j.rotation.z = ang; corpo.add(j); return j; };
  const bE = membro(-braco[0], braco[1], -0.95, 0.5, 0.26, mao), bD = membro(braco[0], braco[1], 0.95, 0.5, 0.26, maoD ?? mao), pE = membro(-perna[0], perna[1], -0.12, 0.32, 0.25, pe), pD = membro(perna[0], perna[1], 0.12, 0.32, 0.25, pe);
  [pE, pD].forEach(p => { p.children[1].scale.set(1.1, 0.6, 1.5); p.children[1].position.z = 0.1; }); g.add(corpo);
  return { g, corpo, olhos, boca, bocaY, bE, bD, pE, pD };
}
/* a placa com o sinal fica na frente da mão */
const naMao = (j, s) => { s.position.set(0, j.children[1].position.y, 0.29); j.add(s); return s; };
const G = () => new THREE.Group();

export const QUEM = {
  /* Baralho do NOX: a carta laranja, com a moldura escura, um sinal em cada mão */
  naipe: { nome: "Naipe", rotulo: "Naipe, uma carta laranja de baralho com moldura escura, olhos grandes, uma mão com o sinal de menos e outra com o sinal de mais", cor: "#f87600", forma: "carta", monta(){
    const c = G(); c.add(caixa(1.62, 2.1, 0.34, 0.16, mat(0x363435)), poe(caixa(1.36, 1.84, 0.34, 0.14, mat(0xf87600)), 0, 0, 0.05));
    const T = montar(c, { z: 0.24, olhoY: 0.34, olhoX: 0.31, bocaY: -0.18, face: 0.5, braco: [0.8, 0], perna: [0.38, -1.02], mao: 0xffffff, pe: 0x363435 }); T.sE = naMao(T.bE, sinal("−", "#9a3b00", 0.46)); T.sD = naMao(T.bD, sinal("+", "#9a3b00", 0.46)); return T; } },
  /* DOMINOX: a peça de dominó azul-violeta, com a divisória, o pino e o quadro vermelho */
  domi: { nome: "Domi", rotulo: "Domi, uma peça de dominó azul-violeta em pé, com a linha e o pino no meio, olhos na metade de cima, sorriso na de baixo e luvas vermelhas", cor: "#3d4096", forma: "peca", monta(){
    const c = G(), b = mat(0xffffff); c.add(caixa(1.4, 2.4, 0.46, 0.16, mat(0x3d4096)), poe(caixa(1.16, 0.06, 0.04, 0.02, b, 2), 0, 0, 0.25), poe(bola(0.12, mat(0xffd34d)), 0, 0, 0.25));
    const T = montar(c, { z: 0.27, olhoY: 0.56, olhoX: 0.29, bocaY: -0.42, face: 0.46, braco: [0.7, 0], perna: [0.34, -1.16], mao: 0xff3b41, pe: 0x24256b, bocaCor: 0xffffff }); return T; } },
  /* OxiCartas: o oxigênio com chapéu de feiticeiro e os dois pares de elétrons livres */
  oxi: { nome: "Oxi", rotulo: "Oxi, um átomo de oxigênio vermelho com chapéu preto de feiticeiro e dois pares de elétrons livres, um de cada lado", cor: "#d93a33", forma: "bola", monta(){
    const c = G(), p = mat(0x1f1e22), o = mat(0xffd21a), ch = G(); c.add(bola(0.98, mat(0xd93a33), 40)); ch.add(cil(0.95, 0.95, 0.07, p), poe(cil(0.06, 0.55, 1.05, p), 0, 0.54, 0), poe(cil(0.545, 0.575, 0.14, o), 0, 0.12, 0)); ch.position.set(0, 0.78, -0.02); ch.rotation.z = -0.1; c.add(ch);
    const par = G(); [-1, 1].forEach(s => [-0.13, 0.13].forEach(d => par.add(poe(bola(0.085, o), 1.2 * s, 0.42 + d, 0)))); c.add(par); const T = montar(c, { curvo: 0.98, olhoY: 0.2, olhoX: 0.33, bocaY: -0.3, face: 0.58, braco: [0.9, -0.15], perna: [0.38, -0.84], pe: 0x1f1e22 }); T.pulsa = par; return T; } },
  /* AzoCartas: o nitrogênio azul com chapéu de feiticeiro e o seu único par de elétrons livre, em cima, do lado direito */
  azo: { nome: "Azo", rotulo: "Azo, um átomo de nitrogênio azul com chapéu preto de feiticeiro e um par de elétrons livre", cor: "#2f5fd0", forma: "bola", monta(){
    const c = G(), p = mat(0x1f1e22), o = mat(0xffd21a), ch = G(); c.add(bola(0.98, mat(0x2f5fd0), 40)); ch.add(cil(0.95, 0.95, 0.07, p), poe(cil(0.06, 0.55, 1.05, p), 0, 0.54, 0), poe(cil(0.545, 0.575, 0.14, o), 0, 0.12, 0)); ch.position.set(0, 0.78, -0.02); ch.rotation.z = 0.1; c.add(ch);
    const par = G(); [-0.13, 0.13].forEach(d => par.add(poe(bola(0.085, o), 1.2, 0.42 + d, 0))); c.add(par); const T = montar(c, { curvo: 0.98, olhoY: 0.2, olhoX: 0.33, bocaY: -0.3, face: 0.58, braco: [0.9, -0.15], perna: [0.38, -0.84], pe: 0x1f1e22 }); T.pulsa = par; return T; } },
  /* OxiNomes: o carbono, com as quatro ligações e o crachá. Os dois braços de cima são ligações com um átomo na ponta */
  nomi: { nome: "Nomi", rotulo: "Nomi, um átomo de carbono cinza-escuro com quatro braços, sorriso branco e um crachá com o seu nome", cor: "#3c444b", forma: "bola", monta(){
    const c = G(); c.add(bola(0.98, mat(0x3c444b), 40)); [[-1, 0xffd21a], [1, 0xd3202a]].forEach(([s, k]) => { const b = cil(0.1, 0.1, 1, mat(0xf4f6f8), 16), j = G(); b.position.y = 0.5; j.add(b, poe(bola(0.25, mat(k)), 0, 1.08, 0)); j.position.set(0.55 * s, 0.6, -0.1); j.rotation.z = -0.8 * s; c.add(j); });
    const T = montar(c, { curvo: 0.98, olhoY: 0.3, olhoX: 0.33, bocaY: -0.1, bocaCor: 0xffffff, face: 0.62, braco: [0.9, -0.2], perna: [0.38, -0.84], mao: 0xffffff, maoD: 0x1257b0, pe: 0x0a7a3c });
    const cr = G(), pl = caixa(0.98, 0.44, 0.08, 0.04, mat(0xffffff)), cv = document.createElement("canvas"); cv.width = 384; cv.height = 160; const x = cv.getContext("2d"); ["#d3202a", "#ffd21a", "#0a7a3c", "#1257b0"].forEach((q, i) => { x.fillStyle = q; x.fillRect(i * 96, 0, 96, 34); }); x.fillStyle = "#1f1e22"; x.font = "900 104px Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("NOMI", 192, 102);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.375), new THREE.MeshBasicMaterial({ map: tx })); fr.position.z = 0.045; cr.add(pl, fr); cr.position.set(0, -0.6, 0.86); cr.rotation.set(0.42, 0, 0.06); c.add(cr); return T; } },
  /* EletroGiro: a própria roleta, com os subníveis s, p, d e f em quatro cores */
  giro: { nome: "Giro", rotulo: "Giro, uma roleta redonda de oito divisões coloridas, com ponteiro vermelho em cima e o rosto no centro", cor: "#e8a400", forma: "roda", monta(){
    const c = G(), r = G(), C = [0xe23b3b, 0xf2b705, 0x2f7de1, 0x2fa35b]; for (let i = 0; i < 8; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.4, 10, 1, false, i * Math.PI / 4, Math.PI / 4), mat(C[i % 4])); f.rotation.x = Math.PI / 2; r.add(f); } r.add(aro(1.12, 0.09, mat(0xf4f6f8))); c.add(r);
    const m = cil(0.78, 0.78, 0.46, mat(0xfff4d6)); m.rotation.x = Math.PI / 2; c.add(m); const p = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.4, 20), mat(0xb3161d)); p.rotation.z = Math.PI; c.add(poe(p, 0, 1.25, 0.12));
    const T = montar(c, { z: 0.24, olhoY: 0.16, olhoX: 0.27, olhoR: 0.22, bocaY: -0.24, face: 0.5, braco: [1.12, 0], perna: [0.42, -1.06], pe: 0x22313d }); T.gira = r; return T; } },
  /* Dados Pauling: um dado vermelho com as pintas nas laterais */
  dadinho: { nome: "Dadinho", rotulo: "Dadinho, um dado vermelho de cantos arredondados, com pintas brancas nas laterais e em cima", cor: "#c8322b", forma: "dado", monta(){
    const c = G(), b = BRANCO(); c.add(caixa(1.8, 1.8, 1.8, 0.3, mat(0xc8322b))); [[0.4, 0.4], [0, 0], [-0.4, -0.4]].forEach(([y, z]) => { const p = bola(0.11, b, 16); p.scale.x = 0.35; c.add(poe(p, 0.91, y, z)); }); [[0.35, 0.35], [-0.35, -0.35]].forEach(([y, z]) => { const p = bola(0.11, b, 16); p.scale.x = 0.35; c.add(poe(p, -0.91, y, z)); }); const u = bola(0.16, b, 18); u.scale.y = 0.3; c.add(poe(u, 0, 0.91, 0));
    return montar(c, { z: 0.9, pe: 0x3a1512, braco: [0.9, 0], perna: [0.45, -0.88] }); } },
  /* Roletas Pauling: o elétron, com a seta do spin na cabeça */
  spin: { nome: "Spin", rotulo: "Spin, um elétron azul com uma seta amarela girando em cima, que lembra o spin, e uma órbita em volta", cor: "#1c6fc9", forma: "bola", monta(){
    const c = G(), a = mat(0xffd21c), s = G(), o = aro(1.32, 0.03, mat(0x9fd0ff)); c.add(bola(0.95, mat(0x1c6fc9), 40)); o.rotation.set(1.25, 0.2, 0); c.add(o); const h = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 4), a); s.add(poe(cil(0.07, 0.07, 0.42, a, 12), 0, 0.2, 0), poe(h, 0, 0.56, 0)); s.position.y = 0.93; c.add(s);
    const T = montar(c, { curvo: 0.95, olhoY: 0.2, olhoX: 0.33, bocaY: -0.28, face: 0.57, braco: [0.88, -0.1], perna: [0.38, -0.82], pe: 0x0d3560 }); T.gira = s; T.eixo = "y"; return T; } },
  /* Dominó Inorgânico: um cristal de cloreto de sódio, com os dois íons alternados nas pontas */
  salino: { nome: "Salino", rotulo: "Salino, um cubo de cristal azul-claro com esferas verdes e roxas alternadas nas pontas, como o cloreto de sódio", cor: "#5aa7d8", forma: "dado", monta(){
    const c = G(), na = mat(0x8e5bd0), cl = mat(0x37b04a); c.add(caixa(1.62, 1.62, 1.62, 0.12, mat(0x8fd0f2, { roughness: 0.15 }))); [-1, 1].forEach(x => [-1, 1].forEach(y => [-1, 1].forEach(z => c.add(poe(bola(x * y * z > 0 ? 0.29 : 0.2, x * y * z > 0 ? cl : na), x * 0.8, y * 0.8, z * 0.8)))));
    return montar(c, { z: 0.82, olhoY: 0.2, olhoX: 0.32, bocaY: -0.26, face: 0.54, braco: [0.95, 0], perna: [0.4, -0.84], pe: 0x1d4e70 }); } },
  /* NÚCLEO LAB: o núcleo, com prótons e nêutrons */
  nuclinho: { nome: "Nuclinho", rotulo: "Nuclinho, um núcleo feito de prótons vermelhos e nêutrons cinza, com um elétron em órbita", cor: "#d8452e", forma: "bola", monta(){
    const c = G(), v = mat(0xd8452e), n = mat(0x9aa7b1), N = 26; c.add(bola(0.72, mat(0x7a2a20))); for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996; c.add(poe(bola(0.33, i % 2 ? v : n, 20), Math.cos(a) * r * 0.7, y * 0.7, Math.sin(a) * r * 0.7)); }
    const o = G(), t = aro(1.36, 0.028, mat(0x7fe3ff)); o.add(t, poe(bola(0.12, mat(0x7fe3ff)), 1.36, 0, 0)); const f = G(); f.rotation.set(1.2, 0.25, 0); f.add(o); c.add(f); const T = montar(c, { curvo: 1.08, olhoY: 0.2, olhoX: 0.33, bocaY: -0.3, face: 0.58, braco: [0.92, -0.1], perna: [0.38, -0.86], pe: 0x4a1a14 }); T.gira = o; return T; } },
  /* Farm Atômico: o átomo do sítio, com chapéu de palha */
  tomito: { nome: "Tomito", rotulo: "Tomito, um átomo verde com chapéu de palha e um elétron em órbita", cor: "#5a9e2f", forma: "bola", monta(){
    const c = G(), p = mat(0xe3b85a, { roughness: 0.8 }), ch = G(); c.add(bola(0.95, mat(0x6db33f), 40)); ch.add(cil(1.12, 1.12, 0.07, p), poe(cil(0.5, 0.62, 0.42, p), 0, 0.22, 0), poe(cil(0.635, 0.64, 0.11, mat(0xb3261e)), 0, 0.1, 0)); ch.position.y = 0.72; c.add(ch);
    const o = G(), f = G(); o.add(aro(1.4, 0.025, mat(0xbfe6ff)), poe(bola(0.12, mat(0x2f7de1)), 1.4, 0, 0)); f.rotation.set(1.35, 0.15, 0); f.position.y = -0.1; f.add(o); c.add(f); const T = montar(c, { curvo: 0.95, olhoY: 0.14, olhoX: 0.33, bocaY: -0.32, face: 0.56, braco: [0.88, -0.15], perna: [0.38, -0.82], pe: 0x6b4423 }); T.gira = o; return T; } },
  /* GeoMol Quest: um octaedro, uma das formas da geometria molecular */
  geo: { nome: "Geo", rotulo: "Geo, um octaedro roxo com esferas claras nas seis pontas, como a molécula SF₆", cor: "#6b3fd0", forma: "losango", monta(){
    const c = G(), m = mat(0x7b4fe0, { flatShading: true }), o = new THREE.Mesh(new THREE.OctahedronGeometry(1.25), m), b = mat(0xffe27a); o.rotation.y = Math.PI / 4; c.add(o); const d = 1.25 * Math.SQRT1_2; [[0, 1.25, 0], [0, -1.25, 0], [d, 0, d], [-d, 0, d], [d, 0, -d], [-d, 0, -d]].forEach(([x, y, z]) => c.add(poe(bola(0.19, b), x, y, z)));
    return montar(c, { z: 0.72, olhoY: 0.2, olhoX: 0.3, olhoR: 0.23, bocaY: -0.24, face: 0.5, braco: [0.92, 0], perna: [0.36, -0.86], pe: 0x3a1f80 }); } },
  /* Aura Orgânica: a semente que brota */
  broto: { nome: "Broto", rotulo: "Broto, uma semente verde-clara com duas folhas na cabeça", cor: "#4caf50", forma: "bola", monta(){
    const c = G(), k = bola(0.98, mat(0x8bd17c), 40), v = mat(0x2e8b3d), t = G(); k.scale.set(0.95, 1.05, 0.95); c.add(k); t.add(poe(cil(0.05, 0.07, 0.4, v, 12), 0, 0.18, 0)); [-1, 1].forEach(s => { const f = bola(0.34, v); f.scale.set(1.15, 0.22, 0.6); f.rotation.z = 0.5 * s; t.add(poe(f, 0.34 * s, 0.48, 0)); }); t.position.y = 0.98; c.add(t);
    const T = montar(c, { curvo: 0.96, olhoY: 0.18, olhoX: 0.33, bocaY: -0.3, face: 0.56, braco: [0.88, -0.1], perna: [0.38, -0.86], pe: 0x7a4a22 }); T.balanca = t; return T; } },
  /* LABQUIM: o béquer, com graduação e líquido azul */
  bequer: { nome: "Béquer", rotulo: "Béquer, um béquer de vidro com graduação branca, líquido azul-esverdeado até a metade e óculos de proteção", cor: "#1597a5", forma: "bequer", monta(){
    const c = G(), l = mat(0x22b8c5, { transparent: true, opacity: 0.88 }), b = mat(0xffffff), o = mat(0x153a56); c.add(poe(cil(0.86, 0.86, 1.15, l), 0, -0.35, 0)); const v = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.95, 48, 1, true), vidro(0xcfeeff)); c.add(v, poe(cil(0.95, 0.95, 0.08, vidro(0xcfeeff, 0.6)), 0, -0.95, 0)); const r = aro(0.96, 0.05, vidro(0xe8f8ff, 0.8)); r.rotation.x = Math.PI / 2; c.add(poe(r, 0, 0.97, 0));
    for (let i = 0; i < 5; i++) { const a = 0.98, m = caixa(i % 2 ? 0.16 : 0.26, 0.04, 0.03, 0.01, b, 2); m.rotation.y = a; c.add(poe(m, Math.sin(a) * 0.96, -0.62 + i * 0.28, Math.cos(a) * 0.96)); }
    const T = montar(c, { curvo: 0.96, olhoY: 0.28, olhoX: 0.33, bocaY: -0.28, face: 0.6, braco: [0.95, -0.05], perna: [0.42, -0.94], pe: 0x153a56 }); T.olhos.forEach(e => { const q = aro(0.31, 0.045, o); q.position.set(e.position.x, e.position.y, e.position.z + 0.14); c.add(q); }); return T; } },
  /* Roleta da Probabilidade: a bolinha da roleta, com as casas vermelhas, pretas e a verde do zero girando em volta */
  acaso: { nome: "Acaso", rotulo: "Acaso, a bolinha branca da roleta, com um anel de casas vermelhas e pretas e uma verde girando em volta", cor: "#d9dee2", forma: "bola", monta(){
    const c = G(), r = G(), f = G(), N = 13; c.add(bola(0.95, mat(0xf3f1ea, { roughness: 0.18 }), 40)); for (let i = 0; i < N; i++) { const a = i * Math.PI * 2 / N, k = caixa(0.52, 0.16, 0.2, 0.05, mat(i ? (i % 2 ? 0xc8102e : 0x1b1b1f) : 0x1a9c55), 4); k.rotation.y = a; r.add(poe(k, Math.sin(a) * 1.32, 0, Math.cos(a) * 1.32)); }
    f.rotation.set(0.32, 0, 0.12); f.position.y = -0.62; f.add(r); c.add(f); const T = montar(c, { curvo: 0.95, olhoY: 0.28, olhoX: 0.33, bocaY: -0.14, face: 0.56, braco: [0.9, 0.05], perna: [0.38, -0.84], pe: 0x14532d }); T.gira = r; T.eixo = "y"; return T; } }
};
