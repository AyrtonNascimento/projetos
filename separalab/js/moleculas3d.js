/* SeparaLab 360° · moléculas, íons e retículos em 3D (bola e vareta, cores CPK).
   Coordenadas em ångström, geometria aproximada (didática). Materiais complexos (óleo, areia, argila,
   madeira, plásticos) aparecem pela unidade que os representa, e a legenda diz isso. */
import * as THREE from "three";

/* elemento: [cor, raio (Å, reduzido para caber no modelo bola e vareta)] */
export const ELEM = {
  H: [0xf4f4f4, 0.32], C: [0x3a3d42, 0.55], O: [0xe0352b, 0.52], N: [0x3060e8, 0.53], S: [0xf2d33a, 0.68],
  Na: [0x9c5fe0, 0.62, 1], Cl: [0x2fc457, 0.85, -1], K: [0x8f40d4, 0.78, 1], Cu: [0xc87533, 0.6, 2], I: [0x7a1f9a, 0.9],
  Si: [0xd9b48a, 0.66], Al: [0xb9a3a3, 0.66], Fe: [0xd06a3a, 0.62], Au: [0xf2c230, 0.66], Mg: [0x6fd12a, 0.6],
  Ar: [0x6fc7e0, 0.7], P: [0xff8a1c, 0.66]
};
const a = (e, x, y, z = 0) => [e, x, y, z];
function cadeia(n, el = "C", passo = 1.26, h = true){
  const at = []; for (let i = 0; i < n; i++) at.push(a(el, i * passo, (i % 2) * 0.85, 0));
  if (h) for (let i = 0; i < n; i++) at.push(a("H", i * passo, (i % 2) ? 1.75 : -0.9, 0.55), a("H", i * passo, (i % 2) ? 1.2 : -0.35, -0.95));
  return at;
}
function anel(n, r, els, y0 = 0, x0 = 0){
  const at = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; at.push(a(els[i % els.length], x0 + Math.cos(t) * r, y0 + Math.sin(t) * r, (i % 2 ? .25 : -.25))); } return at;
}
const tetra = (c, l, d = 1.55) => [a(c, 0, 0, 0), a(l, d, d * .0, 0), a(l, -d * .33, d * .94, 0), a(l, -d * .33, -d * .47, d * .82), a(l, -d * .33, -d * .47, -d * .82)];

/* unidade de cada substância do SeparaLab. ions: unidades separadas (sem ligação entre elas) */
export const MOL = {
  agua: { nome: "molécula de água (H₂O)", at: [a("O", 0, 0), a("H", 0.76, 0.59), a("H", -0.76, 0.59)] },
  etanol: { nome: "molécula de etanol (C₂H₅OH)", at: [a("C", 0, 0), a("C", 1.52, 0), a("O", 2.05, 1.3), a("H", 2.95, 1.25), a("H", -.4, -1, 0), a("H", -.4, .5, .85), a("H", -.4, .5, -.85), a("H", 1.9, -.6, .85), a("H", 1.9, -.6, -.85)] },
  acetona: { nome: "molécula de acetona (C₃H₆O)", at: [a("C", 0, 0), a("O", 0, 1.22), a("C", -1.3, -.75), a("C", 1.3, -.75), a("H", -2.1, -.1), a("H", 2.1, -.1), a("H", -1.4, -1.6, .6), a("H", 1.4, -1.6, -.6)] },
  hexano: { nome: "molécula de hexano (C₆H₁₄)", at: cadeia(6) },
  oleo: { nome: "triglicerídeo (unidade do óleo, simplificada)", at: [...cadeia(3, "C", 1.3, false).map(([e, x, y, z]) => a(e, y, x - 1.3, z)), a("O", 1.1, -1.3), a("O", 1.1, 0), a("O", 1.1, 1.3), ...[-1.3, 0, 1.3].flatMap(y => cadeia(7, "C", 1.26, false).map(([e, x, yy, z]) => a(e, 2.2 + x, y + yy * .35, z)))] },
  nacl: { nome: "íons Na⁺ e Cl⁻", ions: true, at: [a("Na", 0, 0), a("Cl", 2.8, 0)] },
  sacarose: { nome: "molécula de sacarose (C₁₂H₂₂O₁₁)", at: [...anel(6, 1.4, ["C", "C", "C", "C", "C", "O"]), a("O", 2.3, .3), ...anel(5, 1.25, ["C", "C", "C", "C", "O"], .4, 4.3), a("O", -2.4, .6), a("O", .2, -2.4), a("O", 4.6, -1.9), a("O", 5.9, 1.4)] },
  kno3: { nome: "íons K⁺ e NO₃⁻", ions: true, at: [a("K", 0, 0), a("N", 3, 0), a("O", 4.25, 0), a("O", 2.4, 1.08), a("O", 2.4, -1.08)] },
  cuso4: { nome: "íons Cu²⁺ e SO₄²⁻", ions: true, at: [a("Cu", 0, 0), ...tetra("S", "O", 1.5).map(([e, x, y, z]) => a(e, x + 3.4, y, z))] },
  iodo: { nome: "molécula de iodo (I₂)", at: [a("I", 0, 0), a("I", 2.67, 0)] },
  clorofila: { nome: "clorofila (anel com magnésio, simplificado)", at: [a("Mg", 0, 0), ...anel(4, 2, ["N"]), ...anel(12, 3.2, ["C"]), ...cadeia(6, "C", 1.26, false).map(([e, x, y, z]) => a(e, 3.4 + x, -3 + y * .5, z))] },
  areia: { nome: "SiO₂: unidade do quartzo, o principal mineral da areia", rede: true, at: tetra("Si", "O", 1.6) },
  argila: { nome: "silicato de alumínio (unidade da argila)", rede: true, at: [...tetra("Si", "O", 1.6), a("Al", -2.6, 1.2), a("O", -2.6, 2.8)] },
  vidro: { nome: "SiO₂ amorfo (vidro)", rede: true, at: tetra("Si", "O", 1.6) },
  pedras: { nome: "silicatos (minerais das rochas)", rede: true, at: tetra("Si", "O", 1.6) },
  ferro: { nome: "átomos de ferro (retículo metálico)", atomo: "Fe" },
  ouro: { nome: "átomos de ouro", atomo: "Au" },
  aluminio: { nome: "átomos de alumínio", atomo: "Al" },
  enxofre: { nome: "molécula S₈ (anel de oito átomos)", at: anel(8, 2.3, ["S"]) },
  carvao: { nome: "camada de carbono (grafite)", at: [...anel(6, 1.42, ["C"]), ...anel(6, 1.42, ["C"], 0, 2.46)] },
  naftaleno: { nome: "molécula de naftaleno (C₁₀H₈)", at: [...anel(6, 1.4, ["C"]), ...anel(6, 1.4, ["C"], 0, 2.42)] },
  serragem: { nome: "celulose (cadeia de glicose, unidade da madeira)", at: [...anel(6, 1.4, ["C", "C", "C", "C", "C", "O"]), a("O", 2.3, 0), ...anel(6, 1.4, ["C", "C", "C", "C", "C", "O"], 0, 4.6)] },
  casca: { nome: "celulose (unidade das cascas e da palha)", at: [...anel(6, 1.4, ["C", "C", "C", "C", "C", "O"]), a("O", 2.3, 0), ...anel(6, 1.4, ["C", "C", "C", "C", "C", "O"], 0, 4.6)] },
  feijao: { nome: "amido (cadeia de glicose, principal componente do grão)", at: [...anel(6, 1.4, ["C", "C", "C", "C", "C", "O"]), a("O", 2.3, .6), ...anel(6, 1.4, ["C", "C", "C", "C", "C", "O"], 1, 4.5)] },
  plastico_pet: { nome: "unidade do PET (poliéster)", at: [...anel(6, 1.4, ["C"]), a("C", 2.6, 0), a("O", 3.1, 1.1), a("O", 3.4, -1), a("C", -2.6, 0), a("O", -3.1, 1.1), a("O", -3.4, -1)] },
  plastico_pp: { nome: "unidade do polipropileno", at: cadeia(6, "C", 1.26, false).concat([a("C", 1.26, 2.2), a("C", 3.78, 2.2), a("C", 6.3, 2.2)]) },
  n2: { nome: "molécula de nitrogênio (N₂)", at: [a("N", 0, 0), a("N", 1.1, 0)] },
  o2: { nome: "molécula de oxigênio (O₂)", at: [a("O", 0, 0), a("O", 1.21, 0)] },
  ar_g: { nome: "átomo de argônio", atomo: "Ar" },
  co2: { nome: "molécula de CO₂", at: [a("O", -1.16, 0), a("C", 0, 0), a("O", 1.16, 0)] },
  gordura: { nome: "triglicerídeo (gordura do leite)", ref: "oleo" },
  caseina: { nome: "micela de caseína (aglomerado de proteínas, simplificada)", bolha: 0xfaf7ec },
  hemacias: { nome: "hemácia (célula em forma de disco)", celula: 0xb3202a },
  leucocitos: { nome: "leucócito (célula)", bolha: 0xf2efe6 },
  plasma: { nome: "água do plasma", ref: "agua" }
};
export const infoMol = id => { const m = MOL[id] || {}; return m.ref ? { ...MOL[m.ref], nome: m.nome } : m; };

const geoE = new THREE.SphereGeometry(1, 18, 12), geoL = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
const mats = new Map();
const matE = (cor, op = 1) => { const k = cor + ":" + op; if (!mats.has(k)) mats.set(k, new THREE.MeshPhysicalMaterial({ color: cor, roughness: .28, clearcoat: .7, clearcoatRoughness: .2, transparent: op < 1, opacity: op })); return mats.get(k); };
export const ESCALA = 0.0011;   // m por Å na cena do béquer (o modelo fica ampliado ~10 milhões de vezes)

/* uma unidade pronta (THREE.Group) com raio aproximado em userData.r */
export function molecula(id, s = ESCALA){
  const m = infoMol(id), g = new THREE.Group();
  if (m.celula) { const d = new THREE.Mesh(new THREE.TorusGeometry(2.6 * s, 1.5 * s, 10, 20), matE(m.celula)); const c = new THREE.Mesh(new THREE.CylinderGeometry(2.4 * s, 2.4 * s, 1.2 * s, 18), matE(m.celula)); c.rotation.x = Math.PI / 2; g.add(d, c); g.userData.r = 4 * s; return g; }
  if (m.bolha) { for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(geoE, matE(m.bolha)); b.scale.setScalar((1.2 + (i % 3) * .3) * s); b.position.set(Math.cos(i * 2.4) * 1.6 * s, Math.sin(i * 1.7) * 1.6 * s, Math.sin(i * 2.9) * 1.4 * s); g.add(b); } g.userData.r = 3.2 * s; return g; }
  const at = m.atomo ? [a(m.atomo, 0, 0)] : (m.at || [a("C", 0, 0)]);
  const c = at.reduce((v, [, x, y, z]) => v.add(new THREE.Vector3(x, y, z)), new THREE.Vector3()).divideScalar(at.length);
  const pos = at.map(([, x, y, z]) => new THREE.Vector3(x, y, z).sub(c));
  at.forEach(([e], i) => { const [cor, r] = ELEM[e] || ELEM.C; const b = new THREE.Mesh(geoE, matE(cor)); b.scale.setScalar(r * s); b.position.copy(pos[i]).multiplyScalar(s); g.add(b); });
  if (!m.ions) for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
    const d = pos[i].distanceTo(pos[j]); if (d > 1.95 || d < .5) continue;
    const l = new THREE.Mesh(geoL, matE(0xb8bec6)); l.scale.set(.14 * s, d * s, .14 * s);
    l.position.copy(pos[i]).add(pos[j]).multiplyScalar(s / 2); l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos[j].clone().sub(pos[i]).normalize()); g.add(l);
  }
  g.userData.r = Math.max(...pos.map(p => p.length())) * s + 0.8 * s;
  return g;
}
export const ELEM_NOME = { H: "hidrogênio", C: "carbono", O: "oxigênio", N: "nitrogênio", S: "enxofre", Na: "sódio", Cl: "cloro", K: "potássio", Cu: "cobre", I: "iodo", Si: "silício", Al: "alumínio", Fe: "ferro", Au: "ouro", Mg: "magnésio", Ar: "argônio" };
export const corHex = e => "#" + (ELEM[e] || ELEM.C)[0].toString(16).padStart(6, "0");
export const elementosDe = id => { const m = infoMol(id); return [...new Set(m.atomo ? [m.atomo] : (m.at || []).map(x => x[0]))]; };
