/* SeparaLab 360° · moléculas, íons e retículos em 3D (bola e vareta, cores CPK).
   Coordenadas em ångström, geometria aproximada (didática). Materiais complexos (óleo, areia, argila,
   madeira, plásticos) aparecem pela unidade que os representa, e a legenda diz isso. */
import * as THREE from "three";
import { ELEM, MOL, infoMol } from "./molecdados.js?v=20261224d";
export { ELEM, MOL, infoMol, ELEM_NOME, corHex, elementosDe } from "./molecdados.js?v=20261224d";

const geoE = new THREE.SphereGeometry(1, 18, 12), geoL = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
const mats = new Map();
const matE = (cor, op = 1) => { const k = cor + ":" + op; if (!mats.has(k)) mats.set(k, new THREE.MeshPhysicalMaterial({ color: cor, roughness: .28, clearcoat: .7, clearcoatRoughness: .2, transparent: op < 1, opacity: op })); return mats.get(k); };
/* vareta só se a distância for menor que 1,6 × a soma dos raios: liga O–H (0,96 Å) e não H···H (1,52 Å) na água, e liga o I–I (2,67 Å) */
export const ligados = (e1, e2, d) => d > .5 && d < 1.6 * ((ELEM[e1] || ELEM.C)[1] + (ELEM[e2] || ELEM.C)[1]);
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
    const d = pos[i].distanceTo(pos[j]); if (!ligados(at[i][0], at[j][0], d)) continue;
    const l = new THREE.Mesh(geoL, matE(0xb8bec6)); l.scale.set(.14 * s, d * s, .14 * s);
    l.position.copy(pos[i]).add(pos[j]).multiplyScalar(s / 2); l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos[j].clone().sub(pos[i]).normalize()); g.add(l);
  }
  g.userData.r = Math.max(...pos.map(p => p.length())) * s + 0.8 * s;
  return g;
}
