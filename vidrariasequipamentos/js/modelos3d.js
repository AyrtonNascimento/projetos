/* =========================================================
   LABQUIM · modelos 3D procedurais das vidrarias e equipamentos
   Cada material do acervo (acervo.js) tem aqui um construtor que devolve um THREE.Group
   em METROS e em TAMANHO REAL (base em y = 0, centrado em x/z). Assim a RA põe o objeto
   na mesa no tamanho verdadeiro, e a RV/visor podem ampliar ou reduzir.
   Material novo no acervo → novo construtor em CONSTRUTORES (mesmo id).
   ========================================================= */
import * as THREE from "three";

const PI = Math.PI;
const V2 = THREE.Vector2, V3 = THREE.Vector3;

/* ---------- materiais (cache) ---------- */
const cache = new Map();
function mat(chave, fazer){ if (!cache.has(chave)) cache.set(chave, fazer()); return cache.get(chave); }
const std = (o) => new THREE.MeshStandardMaterial(o);
const M = {
  vidro: () => mat("vidro", () => std({ color: 0xdff3ff, transparent: true, opacity: 0.3, roughness: 0.06, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false })),
  vidroGrosso: () => mat("vidroG", () => std({ color: 0xcfe9f5, transparent: true, opacity: 0.45, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false })),
  borda: () => mat("borda", () => std({ color: 0xbfe2f2, transparent: true, opacity: 0.6, roughness: 0.1 })),
  liquido: (c = 0x19b3a2, o = 0.72) => mat("liq" + c + o, () => std({ color: c, transparent: true, opacity: o, roughness: 0.15, depthWrite: false })),
  porcelana: () => mat("porc", () => std({ color: 0xf8f6f0, roughness: 0.28 })),
  porcelanaFosca: () => mat("porcF", () => std({ color: 0xe8e2d4, roughness: 0.9 })),
  metal: () => mat("metal", () => std({ color: 0xc3c9d1, metalness: 0.85, roughness: 0.28 })),
  ferro: () => mat("ferro", () => std({ color: 0x3b4048, metalness: 0.55, roughness: 0.5 })),
  latao: () => mat("latao", () => std({ color: 0xc9a25a, metalness: 0.8, roughness: 0.32 })),
  madeira: () => mat("madeira", () => std({ color: 0xc58f55, roughness: 0.75 })),
  cortica: () => mat("cortica", () => std({ color: 0xa8743f, roughness: 0.95 })),
  borracha: (c = 0x2a2a2e) => mat("bor" + c, () => std({ color: c, roughness: 0.85 })),
  plastico: (c = 0xffffff, o = 1) => mat("pl" + c + o, () => std({ color: c, roughness: 0.45, transparent: o < 1, opacity: o, side: o < 1 ? THREE.DoubleSide : THREE.FrontSide, depthWrite: o >= 1 })),
  tinta: () => mat("tinta", () => std({ color: 0x1b2540, roughness: 0.6 })),
  tela: (c = 0x0f3b2e) => mat("tela" + c, () => std({ color: c, roughness: 0.3, emissive: c, emissiveIntensity: 0.6 })),
  chama: (c, o) => mat("ch" + c + o, () => std({ color: c, emissive: c, emissiveIntensity: 1.2, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide })),
  tecido: (c = 0xffffff) => mat("tec" + c, () => std({ color: c, roughness: 0.95, side: THREE.DoubleSide }))
};

/* ---------- primitivas ---------- */
const mesh = (geo, m) => { const o = new THREE.Mesh(geo, m); return o; };
function lathe(pts, m, seg = 48){ return mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new V2(Math.max(r, 0), y)), seg), m); }
/* cilindro com a base em y */
function cil(rt, rb, h, m, y = 0, seg = 32, x = 0, z = 0, aberto = false){ const o = mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, aberto), m); o.position.set(x, y + h / 2, z); return o; }
function caixa(w, h, d, m, x = 0, y = 0, z = 0){ const o = mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); return o; }
function esfera(r, m, x = 0, y = 0, z = 0, seg = 24){ const o = mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), m); o.position.set(x, y, z); return o; }
function anel(R, r, m, y = 0, x = 0, z = 0, arco = 2 * PI){ const o = mesh(new THREE.TorusGeometry(R, r, 10, 48, arco), m); o.rotation.x = PI / 2; o.position.set(x, y, z); return o; }
/* tubo reto entre dois pontos */
function tubo(a, b, r, m, seg = 16){
  const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
  const o = mesh(new THREE.CylinderGeometry(r, r, L, seg), m);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
  return o;
}
const grupo = (...filhos) => { const g = new THREE.Group(); filhos.flat().filter(Boolean).forEach(f => g.add(f)); return g; };

/* raio do perfil na altura y (interpolação linear) */
function raioEm(pts, y){
  for (let i = 1; i < pts.length; i++) {
    const [r0, y0] = pts[i - 1], [r1, y1] = pts[i];
    if ((y >= y0 && y <= y1) || (y <= y0 && y >= y1)) return y1 === y0 ? Math.max(r0, r1) : r0 + (r1 - r0) * (y - y0) / (y1 - y0);
  }
  return pts[pts.length - 1][0];
}
/* líquido dentro de um perfil, entre as alturas h0 e h1 */
function liquido(pts, h1, cor, h0 = null, enc = 0.94){
  const ys = pts.map(p => p[1]);
  const base = h0 === null ? Math.min(...ys) + 0.0008 : h0;
  const prof = [[0, base], [raioEm(pts, base) * enc, base]];
  pts.forEach(([r, y]) => { if (y > base && y < h1) prof.push([r * enc, y]); });
  prof.push([raioEm(pts, h1) * enc, h1], [0, h1]);
  return lathe(prof, M.liquido(cor));
}
/* traços de graduação na frente (+z) */
function marcas(pts, y0, y1, passo, grande = 5){
  const g = new THREE.Group();
  let k = 0;
  for (let y = y0; y <= y1 + 1e-6; y += passo, k++) {
    const r = typeof pts === "number" ? pts : raioEm(pts, y);
    const longo = k % grande === 0, w = Math.min(longo ? 0.012 : 0.006, r * 1.2);
    const t = mesh(new THREE.BoxGeometry(w, 0.0007, 0.0006), M.tinta());
    t.position.set(longo ? 0 : w / 2 - (r > 0.01 ? 0.003 : 0), y, r + 0.0004);
    g.add(t);
  }
  return g;
}
/* frasco de vidro: corpo + borda + (opcional) líquido e marcas */
function frasco(pts, { liq = null, cor = 0x19b3a2, mk = null, grosso = false } = {}){
  const g = grupo(lathe(pts, grosso ? M.vidroGrosso() : M.vidro()));
  const [rt, yt] = pts[pts.length - 1];
  if (rt > 0.002) g.add(anel(rt, Math.max(0.0008, rt * 0.04), M.borda(), yt));
  if (liq) g.add(liquido(pts, liq, cor));
  if (mk) g.add(marcas(pts, ...mk));
  return g;
}
/* perfil de esfera (balões): de baixo até o gargalo */
function perfilBalao(Rb, rGarg, yBase = 0, corteBaixo = null){
  const pts = [];
  const c = corteBaixo === null ? Rb : corteBaixo; // centro da esfera acima da base
  const t0 = corteBaixo === null ? -PI / 2 : Math.asin(-c / Rb), t1 = Math.acos(rGarg / Rb);
  if (corteBaixo !== null) pts.push([0, yBase]);
  for (let i = 0; i <= 24; i++) { const t = t0 + (t1 - t0) * i / 24; pts.push([Rb * Math.cos(t), yBase + c + Rb * Math.sin(t)]); }
  return pts;
}
const pegaCortiça = (R = 0.03) => anel(R, 0.008, M.cortica(), 0.008);

/* ---------- construtores ---------- */
function bequer(){
  const R = 0.034, H = 0.09, p = [[0, 0], [R - 0.003, 0], [R, 0.003], [R, H]];
  const g = frasco(p, { liq: 0.05, mk: [0.02, 0.07, 0.01, 1] });
  const bico = mesh(new THREE.ConeGeometry(0.006, 0.012, 3, 1, true), M.vidro());
  bico.rotation.z = PI / 2; bico.position.set(-R - 0.003, H - 0.003, 0); g.add(bico);
  return g;
}
const PERFIL_ERL = [[0, 0], [0.038, 0], [0.041, 0.004], [0.041, 0.009], [0.015, 0.095], [0.013, 0.1], [0.013, 0.135]];
function erlenmeyer(){ return frasco(PERFIL_ERL, { liq: 0.035, mk: [0.015, 0.055, 0.02, 1] }); }
function balaoRedondo(braco = false){
  const Rb = 0.045, p = perfilBalao(Rb, 0.013, 0.012);
  const yN = p[p.length - 1][1];
  p.push([0.013, yN + 0.075]);
  const g = grupo(pegaCortiça(0.028), frasco(p, { liq: 0.05 }));
  if (braco) g.add(tubo([0.012, yN + 0.05, 0], [0.11, yN + 0.022, 0], 0.0042, M.vidro()));
  return g;
}
function balaoChato(){
  const p = perfilBalao(0.045, 0.013, 0, 0.034);
  const yN = p[p.length - 1][1]; p.push([0.013, yN + 0.075]);
  return frasco(p, { liq: 0.04 });
}
function balaoVolumetrico(){
  const p = [[0, 0], [0.034, 0], [0.04, 0.008], [0.043, 0.03], [0.037, 0.055], [0.02, 0.072], [0.009, 0.082], [0.008, 0.09], [0.008, 0.2]];
  const g = frasco(p, { liq: 0.17, cor: 0x3c8de0 });
  g.add(anel(0.0083, 0.0006, M.tinta(), 0.17));
  g.add(cil(0.0095, 0.0085, 0.016, M.plastico(0x2f6fd6), 0.195));
  return g;
}
function proveta(){
  const g = grupo(cil(0.035, 0.035, 0.006, M.plastico(0x2f6fd6), 0, 6));
  const p = [[0, 0.006], [0.014, 0.006], [0.014, 0.26]];
  g.add(frasco(p, { liq: 0.15, mk: [0.03, 0.24, 0.01, 5] }));
  return g;
}
function bureta(){
  const g = new THREE.Group();
  const p = [[0.0012, 0], [0.003, 0.03], [0.006, 0.045], [0.006, 0.6]];
  g.add(frasco(p, { mk: [0.1, 0.55, 0.01, 5] }));
  g.add(cil(0.0052, 0.0052, 0.38, M.liquido(0x7b61ff), 0.07));
  // torneira
  const t = cil(0.0045, 0.0045, 0.03, M.plastico(0xf4f4f4), -0.015); t.rotation.z = PI / 2; t.position.set(0, 0.04, 0); g.add(t);
  g.add(caixa(0.004, 0.022, 0.004, M.plastico(0x2f6fd6), 0.017, 0.029, 0));
  return g;
}
function pipetaGraduada(){
  const p = [[0.0008, 0], [0.0045, 0.035], [0.0045, 0.34]];
  const g = frasco(p, { mk: [0.06, 0.3, 0.01, 5] });
  g.add(cil(0.004, 0.004, 0.12, M.liquido(0xe0457b), 0.03));
  return g;
}
function pipetaVolumetrica(){
  const p = [[0.0008, 0], [0.0035, 0.035], [0.0035, 0.12], [0.009, 0.135], [0.012, 0.16], [0.009, 0.185], [0.0035, 0.2], [0.0035, 0.42]];
  const g = frasco(p);
  g.add(liquido(p, 0.36, 0xe0457b));
  g.add(anel(0.0038, 0.0006, M.tinta(), 0.36));
  return g;
}
function pipetaPasteur(){
  const p = [[0.0008, 0], [0.0012, 0.07], [0.0035, 0.085], [0.0035, 0.15]];
  return grupo(frasco(p), lathe([[0.004, 0.145], [0.0065, 0.16], [0.008, 0.18], [0.006, 0.195], [0, 0.2]], M.borracha(0xd94b3b)));
}
function contaGotas(){
  const p = [[0.0009, 0], [0.002, 0.015], [0.0035, 0.025], [0.0035, 0.07]];
  return grupo(frasco(p, { liq: 0.03, cor: 0xf2a33a }), lathe([[0.004, 0.066], [0.007, 0.075], [0.008, 0.095], [0.005, 0.105], [0, 0.108]], M.borracha()));
}
function tuboEnsaio(){
  const r = 0.008, p = [];
  for (let i = 0; i <= 10; i++) { const t = -PI / 2 + (PI / 2) * i / 10; p.push([r * Math.cos(t), r + r * Math.sin(t)]); }
  p.push([r, 0.15]);
  return frasco(p, { liq: 0.045, cor: 0xf2a33a });
}
function placaPetri(){
  return grupo(
    frasco([[0, 0], [0.045, 0], [0.045, 0.012]]),
    cil(0.044, 0.044, 0.005, M.liquido(0xf2d98a, 0.85), 0.0008, 40),
    lathe([[0.0475, 0.004], [0.0475, 0.015], [0, 0.015]], M.vidro()),
    esfera(0.004, M.liquido(0xffffff, 0.9), 0.012, 0.006, 0.01, 12), esfera(0.003, M.liquido(0xf28c3a, 0.9), -0.015, 0.006, -0.008, 12)
  );
}
function vidroRelogio(){
  const Rs = 0.08, p = [];
  for (let i = 0; i <= 16; i++) { const r = 0.05 * i / 16; p.push([r, Rs - Math.sqrt(Rs * Rs - r * r)]); }
  const g = frasco(p);
  g.add(esfera(0.006, M.liquido(0x3c8de0, 0.9), 0.004, 0.003, 0, 12));
  return g;
}
function kitassato(){
  const p = PERFIL_ERL.map(([r, y]) => [r * 1.15, y * 1.15]);
  const g = frasco(p, { grosso: true, liq: 0.03 });
  g.add(tubo([0.014, 0.13, 0], [0.05, 0.123, 0], 0.004, M.vidroGrosso()));
  return g;
}
function funilVidro(){
  return frasco([[0.003, 0], [0.003, 0.07], [0.0045, 0.073], [0.045, 0.12], [0.046, 0.122]]);
}
function funilBromo(){
  const p = [[0.004, 0.072], [0.02, 0.09], [0.035, 0.125], [0.038, 0.15], [0.03, 0.18], [0.013, 0.2], [0.01, 0.205], [0.01, 0.22]];
  const g = grupo(frasco([[0.0025, 0], [0.003, 0.06]]), frasco(p));
  g.add(liquido(p, 0.125, 0x3c8de0, 0.073), liquido(p, 0.15, 0xf2c94c, 0.1252));
  const t = cil(0.004, 0.004, 0.028, M.plastico(0xf4f4f4), -0.014); t.rotation.z = PI / 2; t.position.set(0, 0.066, 0); g.add(t);
  g.add(caixa(0.004, 0.02, 0.004, M.plastico(0x2f6fd6), 0.016, 0.056, 0));
  g.add(cil(0.011, 0.009, 0.018, M.plastico(0x2f6fd6), 0.215));
  return g;
}
function funilBuchner(){
  const g = grupo(lathe([[0.007, 0], [0.007, 0.05], [0.012, 0.062], [0.042, 0.076], [0.046, 0.082], [0.046, 0.135], [0.043, 0.135], [0.043, 0.085], [0, 0.085]], M.porcelana()));
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    if (i * i + j * j > 10) continue;
    g.add(cil(0.0016, 0.0016, 0.0006, M.tinta(), 0.0851, 10, i * 0.01, j * 0.01));
  }
  return g;
}
function condensador(){
  const g = grupo(frasco([[0.005, 0], [0.005, 0.42]]), lathe([[0.006, 0.05], [0.016, 0.06], [0.016, 0.36], [0.006, 0.37]], M.vidro()));
  g.add(lathe([[0.0062, 0.062], [0.0152, 0.065], [0.0152, 0.355], [0.0062, 0.358]], M.liquido(0x4aa8ff, 0.28)));
  g.add(tubo([0.015, 0.08, 0], [0.045, 0.08, 0], 0.004, M.vidro()), tubo([0.015, 0.33, 0], [0.045, 0.33, 0], 0.004, M.vidro()));
  return g;
}
function papelFiltro(){
  const disco = cil(0.055, 0.055, 0.0005, M.tecido(0xfbfbf7), 0, 48, -0.035);
  const cone = mesh(new THREE.ConeGeometry(0.03, 0.045, 32, 1, true), M.tecido(0xfbfbf7));
  cone.rotation.x = PI; cone.position.set(0.06, 0.0225 + 0.001, 0);
  return grupo(disco, cone);
}
function dessecador(){
  const g = grupo(lathe([[0, 0], [0.08, 0], [0.09, 0.01], [0.095, 0.085], [0.11, 0.095], [0.115, 0.1]], M.vidroGrosso()));
  g.add(lathe([[0.115, 0.1], [0.115, 0.106], [0.1, 0.135], [0.06, 0.162], [0, 0.168]], M.vidroGrosso()));
  g.add(cil(0.014, 0.018, 0.022, M.vidroGrosso(), 0.165));
  g.add(cil(0.075, 0.082, 0.03, M.liquido(0x3c8de0, 0.9), 0.002));
  const placa = cil(0.092, 0.092, 0.004, M.porcelana(), 0.05, 48); g.add(placa);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; g.add(cil(0.005, 0.005, 0.0006, M.tinta(), 0.0541, 12, Math.cos(a) * 0.06, Math.sin(a) * 0.06)); }
  return g;
}
function bicoBunsen(chama = true){
  const g = grupo(lathe([[0, 0], [0.045, 0], [0.045, 0.006], [0.03, 0.016], [0.01, 0.022], [0, 0.022]], M.ferro()));
  g.add(cil(0.0055, 0.0055, 0.12, M.latao(), 0.02));
  g.add(cil(0.0078, 0.0078, 0.014, M.metal(), 0.028));
  g.add(tubo([0, 0.012, 0], [0.05, 0.012, 0], 0.004, M.latao()));
  for (let i = 1; i <= 3; i++) g.add(cil(0.0052, 0.0052, 0.003, M.latao(), 0.0105, 12, 0.03 + i * 0.006).rotateZ(PI / 2));
  if (chama) {
    const ext = mesh(new THREE.ConeGeometry(0.009, 0.07, 24, 1, true), M.chama(0x6fa8ff, 0.35)); ext.position.y = 0.14 + 0.035;
    const int = mesh(new THREE.ConeGeometry(0.006, 0.03, 24), M.chama(0x2244ff, 0.7)); int.position.y = 0.14 + 0.015;
    g.add(ext, int);
  }
  return g;
}
function manta(){
  const g = grupo(lathe([[0, 0], [0.085, 0], [0.09, 0.01], [0.09, 0.1], [0.085, 0.106], [0.062, 0.106]], M.plastico(0x5b6b84)));
  const cav = []; for (let i = 0; i <= 16; i++) { const t = (PI / 2) * i / 16; cav.push([0.062 * Math.cos(t), 0.106 - 0.055 * Math.sin(t)]); }
  g.add(lathe(cav, M.tecido(0xd9cdb2)));
  g.add(caixa(0.07, 0.045, 0.03, M.plastico(0x2c3646), 0, 0.02, 0.095));
  const k = cil(0.012, 0.012, 0.012, M.plastico(0xe2553a), 0, 24); k.rotation.x = PI / 2; k.position.set(-0.015, 0.045, 0.114); g.add(k);
  g.add(caixa(0.012, 0.007, 0.004, M.tela(0xff4422), 0.017, 0.04, 0.111));
  return g;
}
function telaAquecimento(){
  const L = 0.16, g = grupo(), y = 0.003;
  for (let i = 0; i <= 8; i++) {
    const s = -L / 2 + L * i / 8;
    g.add(tubo([s, y, -L / 2], [s, y, L / 2], 0.0007, M.ferro(), 6), tubo([-L / 2, y + 0.0006, s], [L / 2, y + 0.0006, s], 0.0007, M.ferro(), 6));
  }
  g.add(cil(0.05, 0.05, 0.002, M.porcelanaFosca(), y - 0.001, 40));
  return g;
}
function triangulo(){
  const s = 0.06, g = new THREE.Group(), y = 0.006, R = s / Math.sqrt(3);
  const v = [0, 1, 2].map(i => { const a = PI / 2 + i * 2 * PI / 3; return [Math.cos(a) * R, y, Math.sin(a) * R]; });
  for (let i = 0; i < 3; i++) {
    const a = v[i], b = v[(i + 1) % 3];
    const m1 = a.map((x, k) => x + (b[k] - x) * 0.12), m2 = a.map((x, k) => x + (b[k] - x) * 0.88);
    g.add(tubo(m1, m2, 0.0045, M.porcelana()), tubo(a, b, 0.0012, M.ferro(), 6));
    g.add(tubo(a, a.map((x, k) => k === 1 ? x : x * 1.9), 0.0013, M.ferro(), 6));
  }
  return g;
}
function tripe(){
  const g = grupo(anel(0.06, 0.004, M.ferro(), 0.2));
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; g.add(tubo([Math.cos(a) * 0.06, 0.2, Math.sin(a) * 0.06], [Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08], 0.004, M.ferro())); }
  return g;
}
function suporte(){ return grupo(caixa(0.22, 0.014, 0.13, M.ferro()), cil(0.006, 0.006, 0.6, M.metal(), 0.014, 20, 0, -0.035)); }
const mufa = (x, y) => grupo(caixa(0.024, 0.024, 0.024, M.metal(), x, y - 0.012), tubo([x, y, 0.012], [x, y, 0.03], 0.003, M.metal()));
function argola(){
  return grupo(cil(0.006, 0.006, 0.14, M.metal(), 0, 20, -0.09), mufa(-0.09, 0.08), anel(0.05, 0.0035, M.metal(), 0.08, 0.0),
    tubo([-0.078, 0.08, 0], [-0.05, 0.08, 0], 0.003, M.metal()));
}
function garra(){
  const g = grupo(cil(0.006, 0.006, 0.14, M.metal(), 0, 20, -0.12), mufa(-0.12, 0.08), tubo([-0.108, 0.08, 0], [-0.02, 0.08, 0], 0.004, M.metal()));
  [-1, 1].forEach(s => {
    g.add(tubo([-0.02, 0.08, 0], [0.01, 0.08, s * 0.018], 0.003, M.metal()));
    g.add(caixa(0.045, 0.016, 0.006, M.cortica(), 0.03, 0.072, s * 0.016));
  });
  g.add(tubo([0.02, 0.08, -0.03], [0.02, 0.08, 0.035], 0.002, M.metal()), esfera(0.006, M.plastico(0xe2553a), 0.02, 0.08, 0.037, 12));
  return g;
}
function pincaMadeira(){
  const g = new THREE.Group(), y = 0.006;
  [[-0.0035, 0.04], [0.0035, -0.04]].forEach(([dy, ang]) => { const b = caixa(0.18, 0.005, 0.014, M.madeira(), 0, y + dy); b.rotation.z = ang * 0.15; g.add(b); });
  for (let i = 0; i < 5; i++) { const t = anel(0.006, 0.0008, M.metal(), y + 0.003, -0.03 + i * 0.0025); t.rotation.set(0, PI / 2, 0); g.add(t); }
  return g;
}
function pincaMetalica(){
  const g = new THREE.Group(), y = 0.005;
  [-1, 1].forEach(s => {
    const b = caixa(0.24, 0.004, 0.008, M.metal(), 0, y); b.rotation.y = s * 0.09; g.add(b);
    const p = anel(0.012, 0.002, M.metal(), y + 0.002, 0.12, s * 0.008, PI); p.rotation.set(PI / 2, 0, s * PI / 2); g.add(p);
  });
  g.add(cil(0.006, 0.006, 0.01, M.metal(), y - 0.002, 16, -0.02));
  return g;
}
function estante(){
  const g = grupo(caixa(0.24, 0.01, 0.08, M.madeira()), caixa(0.24, 0.008, 0.08, M.madeira(), 0, 0.07), caixa(0.01, 0.07, 0.08, M.madeira(), -0.115, 0.008), caixa(0.01, 0.07, 0.08, M.madeira(), 0.115, 0.008));
  for (let i = 0; i < 6; i++) g.add(anel(0.0095, 0.0016, M.cortica(), 0.0785, -0.09 + i * 0.036));
  [0, 2, 3].forEach(i => { const t = tuboEnsaio(); t.position.set(-0.09 + i * 0.036, 0.012, 0); g.add(t); });
  return g;
}
function almofariz(){
  const g = grupo(lathe([[0, 0], [0.04, 0], [0.046, 0.012], [0.052, 0.045], [0.054, 0.05], [0.047, 0.05], [0.04, 0.022], [0.02, 0.013], [0, 0.012]], M.porcelana()));
  const p = lathe([[0, 0], [0.012, 0.004], [0.014, 0.016], [0.008, 0.04], [0.007, 0.11], [0.0095, 0.12], [0, 0.126]], M.porcelana());
  p.position.set(0.012, 0.016, 0); p.rotation.z = -0.45; g.add(p);
  g.add(cil(0.03, 0.035, 0.004, M.liquido(0xffffff, 0.95), 0.013));
  return g;
}
function cadinho(){
  const g = grupo(lathe([[0, 0], [0.012, 0], [0.02, 0.035], [0.021, 0.036], [0.019, 0.036], [0.011, 0.003], [0, 0.003]], M.porcelana()));
  const t = lathe([[0, 0.012], [0.006, 0.012], [0.006, 0.008], [0.02, 0.004], [0.022, 0], [0, 0.002]], M.porcelana()); t.position.x = 0.05; g.add(t);
  return g;
}
function capsula(){ return lathe([[0, 0], [0.02, 0], [0.04, 0.018], [0.046, 0.028], [0.043, 0.028], [0.037, 0.019], [0.018, 0.003], [0, 0.003]], M.porcelana()); }
function balanca(){
  const g = grupo(caixa(0.2, 0.08, 0.32, M.plastico(0xeef0f3)));
  const painel = caixa(0.2, 0.03, 0.07, M.plastico(0x2c3646), 0, 0.075, 0.13); g.add(painel);
  g.add(caixa(0.08, 0.016, 0.002, M.tela(0x0e3b2b), 0, 0.083, 0.166));
  [-0.07, -0.05, 0.05, 0.07].forEach(x => g.add(caixa(0.012, 0.006, 0.008, M.plastico(0xe2553a), x, 0.096, 0.15)));
  const vit = mesh(new THREE.BoxGeometry(0.18, 0.2, 0.2), M.vidro()); vit.position.set(0, 0.08 + 0.1, -0.05); g.add(vit);
  g.add(caixa(0.18, 0.006, 0.2, M.plastico(0xeef0f3), 0, 0.28, -0.05));
  g.add(cil(0.04, 0.04, 0.004, M.metal(), 0.09, 40, 0, -0.05));
  return g;
}
function centrifuga(){
  const g = grupo(cil(0.16, 0.17, 0.2, M.plastico(0xeef0f3), 0, 48), lathe([[0.16, 0.2], [0.14, 0.23], [0.08, 0.25], [0, 0.255]], M.plastico(0x9fb3c8, 0.55)));
  g.add(caixa(0.14, 0.07, 0.04, M.plastico(0x2c3646), 0, 0.05, 0.16), caixa(0.05, 0.02, 0.003, M.tela(0x0e3b2b), -0.03, 0.08, 0.181));
  const k = cil(0.012, 0.012, 0.012, M.plastico(0x2f6fd6)); k.rotation.x = PI / 2; k.position.set(0.04, 0.09, 0.18); g.add(k);
  g.add(cil(0.1, 0.1, 0.02, M.metal(), 0.19, 6));
  return g;
}
function estufa(){
  const g = grupo(caixa(0.5, 0.5, 0.45, M.plastico(0xe9e1cf), 0, 0.03));
  [-0.22, 0.22].forEach(x => [-0.19, 0.19].forEach(z => g.add(cil(0.015, 0.015, 0.03, M.borracha(), 0, 12, x, z))));
  g.add(caixa(0.44, 0.34, 0.01, M.plastico(0xd8ceb7), 0, 0.15, 0.228));
  g.add(caixa(0.26, 0.2, 0.004, M.plastico(0x334055, 0.7), 0, 0.22, 0.234));
  g.add(caixa(0.44, 0.08, 0.01, M.plastico(0x2c3646), 0, 0.05, 0.228), caixa(0.1, 0.03, 0.004, M.tela(0x3b0e0e), -0.1, 0.075, 0.234));
  g.add(caixa(0.02, 0.12, 0.02, M.metal(), 0.2, 0.24, 0.245));
  return g;
}
function bastao(){ const b = cil(0.003, 0.003, 0.2, M.vidroGrosso(), -0.1); b.rotation.z = PI / 2; b.position.y = 0.003; return grupo(b); }
function espatula(){
  const g = grupo(caixa(0.14, 0.002, 0.008, M.metal(), 0, 0.002));
  const lam = caixa(0.04, 0.0015, 0.016, M.metal(), 0.085, 0.002); g.add(lam);
  const col = mesh(new THREE.SphereGeometry(0.01, 16, 8, 0, 2 * PI, 0, PI / 2), M.metal()); col.scale.set(1.4, 0.4, 1); col.rotation.x = PI; col.position.set(-0.085, 0.005, 0); g.add(col);
  return g;
}
function pisseta(){
  const p = [[0, 0], [0.035, 0], [0.037, 0.005], [0.037, 0.14], [0.03, 0.16], [0.013, 0.17], [0.013, 0.185]];
  const g = grupo(lathe(p, M.plastico(0xf6f8fb, 0.75)), liquido(p, 0.1, 0x9fd3ff));
  g.add(cil(0.016, 0.016, 0.02, M.plastico(0xf0a02a), 0.182));
  g.add(tubo([0, 0.2, 0], [0, 0.23, 0], 0.003, M.plastico(0xf0a02a)), tubo([0, 0.23, 0], [-0.06, 0.205, 0], 0.003, M.plastico(0xf0a02a)));
  return g;
}
function pera(){
  const g = grupo(lathe([[0, 0.03], [0.018, 0.035], [0.03, 0.055], [0.032, 0.075], [0.025, 0.095], [0.008, 0.105], [0, 0.106]], M.borracha(0xd23b2f)));
  g.add(cil(0.006, 0.006, 0.03, M.borracha(0xd23b2f), 0.0), cil(0.006, 0.006, 0.02, M.borracha(0xd23b2f), 0.1));
  g.add(tubo([0.02, 0.045, 0], [0.045, 0.035, 0], 0.006, M.borracha(0xd23b2f)));
  return g;
}
function pipetador(){
  const g = grupo(cil(0.012, 0.012, 0.11, M.plastico(0x2fa84f), 0.03), lathe([[0.004, 0], [0.009, 0.03]], M.borracha(0x333333)));
  const roda = cil(0.016, 0.016, 0.008, M.plastico(0x1f7a39), 0, 32); roda.rotation.z = PI / 2; roda.position.set(0.012, 0.12, 0); g.add(roda);
  g.add(caixa(0.03, 0.006, 0.01, M.plastico(0x1f7a39), -0.008, 0.14));
  return g;
}
function luvas(){
  const m = M.plastico(0x4a86e8), g = new THREE.Group();
  const palma = mesh(new THREE.SphereGeometry(0.045, 24, 16), m); palma.scale.set(1, 1.25, 0.45); palma.position.y = 0.13; g.add(palma);
  g.add(cil(0.04, 0.036, 0.08, m, 0.02, 24, 0, 0, true));
  const dedos = [[-0.03, 0.17, 0.05, -0.15], [-0.011, 0.18, 0.06, -0.04], [0.009, 0.18, 0.062, 0.03], [0.028, 0.17, 0.052, 0.12]];
  dedos.forEach(([x, y, L, a]) => { const d = mesh(new THREE.CapsuleGeometry(0.0095, L, 6, 12), m); d.position.set(x, y + L / 2, 0); d.rotation.z = -a; g.add(d); });
  const pol = mesh(new THREE.CapsuleGeometry(0.011, 0.045, 6, 12), m); pol.position.set(0.055, 0.12, 0.005); pol.rotation.z = -0.9; g.add(pol);
  return g;
}
/* arco horizontal feito de tubos (ângulo θ: x = R·sen θ, z = R·cos θ, como no CylinderGeometry) */
function arco(R, y, a0, a1, r, m, n = 16){
  const g = new THREE.Group(), p = i => { const t = a0 + (a1 - a0) * i / n; return [R * Math.sin(t), y, R * Math.cos(t)]; };
  for (let i = 0; i < n; i++) g.add(tubo(p(i), p(i + 1), r, m, 8));
  return g;
}
function mascara(){
  const g = new THREE.Group();
  const casca = mesh(new THREE.SphereGeometry(0.06, 32, 16, 0, PI, 0, PI), mat("masc", () => std({ color: 0x8e98a3, roughness: 0.6, side: THREE.DoubleSide })));
  casca.scale.set(0.95, 1.15, 0.75); casca.position.y = 0.075; g.add(casca);
  [-1, 1].forEach(s => { const f = cil(0.026, 0.026, 0.022, M.plastico(0xc04fd0)); f.rotation.z = s * PI / 2; f.position.set(s * 0.064, 0.055 - 0.011, 0.02); g.add(f); });
  g.add(cil(0.012, 0.012, 0.01, M.plastico(0x55606b), 0.03, 20, 0, 0.045).rotateX(PI / 2));
  g.add(arco(0.07, 0.1, PI / 2, 3 * PI / 2, 0.003, M.borracha()), arco(0.065, 0.045, PI / 2, 3 * PI / 2, 0.003, M.borracha()));
  return g;
}
function oculos(){
  const g = new THREE.Group(), R = 0.08, ab = 0.95;
  const v = mesh(new THREE.CylinderGeometry(R, R, 0.05, 40, 1, true, -ab, 2 * ab), mat("visor", () => std({ color: 0xbfe6ff, transparent: true, opacity: 0.45, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })));
  v.position.y = 0.04; g.add(v);
  g.add(arco(R, 0.015, -ab, ab, 0.004, M.plastico(0x2f6fd6)), arco(R, 0.065, -ab, ab, 0.004, M.plastico(0x2f6fd6)));
  [-ab, ab].forEach(t => g.add(tubo([R * Math.sin(t), 0.015, R * Math.cos(t)], [R * Math.sin(t), 0.065, R * Math.cos(t)], 0.004, M.plastico(0x2f6fd6))));
  g.add(arco(R * 0.98, 0.04, ab, 2 * PI - ab, 0.006, M.borracha(0x1b2540), 20));
  [-0.4, 0, 0.4].forEach(t => g.add(caixa(0.008, 0.004, 0.004, M.plastico(0x2f6fd6), R * Math.sin(t), 0.066, R * Math.cos(t))));
  return g;
}
/* ---- novos ---- */
function termometro(){
  const g = grupo(cil(0.0035, 0.0035, 0.29, M.vidroGrosso(), 0.012), esfera(0.005, M.liquido(0xd62e2e, 0.95), 0, 0.01));
  g.add(cil(0.001, 0.001, 0.12, M.liquido(0xd62e2e, 0.95), 0.012, 8));
  g.add(marcas(0.0036, 0.03, 0.28, 0.01, 5));
  return g;
}
function agitador(){
  const g = grupo(caixa(0.18, 0.08, 0.2, M.plastico(0xeef0f3)), caixa(0.16, 0.008, 0.16, M.porcelanaFosca(), 0, 0.08, -0.01));
  g.add(caixa(0.18, 0.04, 0.012, M.plastico(0x2c3646), 0, 0.02, 0.1));
  [-0.045, 0.045].forEach((x, i) => { const k = cil(0.012, 0.012, 0.012, M.plastico(i ? 0x2f6fd6 : 0xe2553a)); k.rotation.x = PI / 2; k.position.set(x, 0.04, 0.11); g.add(k); });
  const b = bequer(); b.position.set(0, 0.088, -0.01); g.add(b);
  const barra = mesh(new THREE.CapsuleGeometry(0.004, 0.02, 4, 10), M.plastico(0xffffff)); barra.rotation.z = PI / 2; barra.position.set(0, 0.093, -0.01); g.add(barra);
  return g;
}
function barraMagnetica(){
  const b = mesh(new THREE.CapsuleGeometry(0.004, 0.022, 6, 16), M.plastico(0xffffff)); b.rotation.z = PI / 2; b.position.y = 0.004;
  const r = anel(0.0043, 0.0008, M.plastico(0xdddddd), 0.004); r.rotation.set(0, PI / 2, 0);
  return grupo(b, r);
}
function phmetro(){
  const g = grupo(caixa(0.16, 0.05, 0.18, M.plastico(0xeef0f3)));
  const p = caixa(0.16, 0.012, 0.09, M.plastico(0x2c3646), 0, 0.05, 0.03); p.rotation.x = -0.35; g.add(p);
  g.add(caixa(0.07, 0.003, 0.03, M.tela(0x0e3b2b), 0, 0.07, 0.04).rotateX(-0.35));
  g.add(cil(0.005, 0.005, 0.3, M.metal(), 0.05, 16, 0.12, -0.05), tubo([0.12, 0.28, -0.05], [0.19, 0.28, -0.05], 0.004, M.metal()));
  g.add(cil(0.006, 0.006, 0.17, M.plastico(0x333333), 0.11, 16, 0.19, -0.05), esfera(0.006, M.vidroGrosso(), 0.19, 0.11, -0.05));
  const b = bequer(); b.position.set(0.19, 0, -0.05); g.add(b);
  g.add(tubo([0.19, 0.28, -0.05], [0.0, 0.05, -0.09], 0.002, M.borracha()));
  return g;
}
function capela(){
  const g = grupo(caixa(1.2, 0.85, 0.75, M.plastico(0xe9e1cf)));
  [-0.3, 0.3].forEach(x => g.add(caixa(0.56, 0.75, 0.01, M.plastico(0xd8ceb7), x, 0.05, 0.376), caixa(0.12, 0.015, 0.015, M.metal(), x, 0.7, 0.385)));
  g.add(caixa(1.2, 0.03, 0.75, M.plastico(0x3b4048), 0, 0.85));
  g.add(caixa(0.06, 1.1, 0.75, M.plastico(0xe9e1cf), -0.57, 0.88), caixa(0.06, 1.1, 0.75, M.plastico(0xe9e1cf), 0.57, 0.88));
  g.add(caixa(1.08, 1.1, 0.02, M.plastico(0xf3f0e8), 0, 0.88, -0.365), caixa(1.2, 0.3, 0.75, M.plastico(0xe9e1cf), 0, 1.98));
  const vid = mesh(new THREE.BoxGeometry(1.08, 0.6, 0.012), M.vidro()); vid.position.set(0, 1.55, 0.33); g.add(vid);
  g.add(caixa(1.08, 0.04, 0.04, M.plastico(0x2c3646), 0, 1.23, 0.33));
  g.add(cil(0.12, 0.12, 0.3, M.metal(), 2.28, 32, 0, -0.1));
  g.add(caixa(0.9, 0.02, 0.02, M.tela(0xfff2c0), 0, 1.95, 0));
  const b = bequer(); b.position.set(-0.2, 0.88, -0.1); g.add(b);
  return g;
}
function micropipeta(){
  const g = grupo(lathe([[0, 0], [0.0012, 0], [0.0035, 0.05], [0.0045, 0.052], [0.0045, 0.06]], M.plastico(0xf2c94c, 0.8)));
  g.add(lathe([[0.004, 0.06], [0.006, 0.11], [0.012, 0.13], [0.014, 0.25], [0.012, 0.26]], M.plastico(0xd8dde4)));
  g.add(caixa(0.012, 0.03, 0.004, M.tela(0x101826), 0, 0.17, 0.0125));
  g.add(cil(0.0035, 0.0035, 0.03, M.plastico(0xd8dde4), 0.26), cil(0.009, 0.009, 0.01, M.plastico(0x2f6fd6), 0.285));
  g.add(caixa(0.025, 0.01, 0.008, M.plastico(0xd8dde4), -0.02, 0.22));
  g.add(caixa(0.004, 0.08, 0.004, M.plastico(0xb5bcc6), 0.012, 0.12));
  return g;
}
function jaleco(){
  const g = new THREE.Group(), m = M.tecido(0xfbfbf8);
  const t = lathe([[0.21, 0.05], [0.2, 0.45], [0.19, 0.7], [0.21, 0.85], [0.16, 0.97], [0.07, 1.0]], m, 40); t.scale.z = 0.55; g.add(t);
  [-1, 1].forEach(s => {
    g.add(tubo([s * 0.19, 0.92, 0], [s * 0.3, 0.42, 0.02], 0.055, m, 20));
    g.add(caixa(0.08, 0.1, 0.004, m, s * 0.1, 0.38, 0.112));
  });
  for (let i = 0; i < 5; i++) g.add(cil(0.008, 0.008, 0.004, M.plastico(0xdddddd), 0.42 + i * 0.11, 12, 0, 0.112).rotateX(PI / 2));
  g.add(caixa(0.004, 0.9, 0.003, M.plastico(0xe0e0e0), 0.015, 0.05, 0.114));
  g.add(anel(0.075, 0.012, m, 0.99, 0, 0.005));
  g.add(tubo([0, 1.0, 0], [0, 1.08, 0], 0.004, M.metal()), anel(0.02, 0.003, M.metal(), 1.1).rotateX(PI / 2));
  return g;
}
function banhoMaria(){
  const g = grupo(caixa(0.36, 0.16, 0.26, M.metal()), caixa(0.32, 0.005, 0.22, M.liquido(0x4aa8ff, 0.6), 0, 0.15));
  g.add(caixa(0.36, 0.06, 0.02, M.plastico(0x2c3646), 0, 0.02, 0.135), caixa(0.06, 0.02, 0.003, M.tela(0x3b0e0e), -0.1, 0.04, 0.146));
  for (let i = 0; i < 3; i++) { const t = tuboEnsaio(); t.position.set(-0.08 + i * 0.08, 0.08, 0); g.add(t); }
  g.add(caixa(0.28, 0.006, 0.05, M.metal(), 0, 0.17));
  return g;
}
function microscopio(){
  const g = grupo(caixa(0.18, 0.03, 0.22, M.plastico(0x2c3646)), cil(0.02, 0.02, 0.012, M.tela(0xfff2c0), 0.03, 24, 0, 0.03));
  const braco = caixa(0.05, 0.3, 0.05, M.plastico(0xeef0f3), 0, 0.02, -0.08); braco.rotation.x = 0.15; g.add(braco);
  g.add(caixa(0.13, 0.01, 0.12, M.plastico(0x2c3646), 0, 0.13, 0.03), caixa(0.075, 0.001, 0.025, M.vidro(), 0, 0.141, 0.03));
  g.add(cil(0.03, 0.03, 0.015, M.metal(), 0.22, 24, 0, 0.03));
  [0, 1, 2].forEach(i => { const a = i * 2 * PI / 3; g.add(cil(0.006, 0.008, 0.03, M.metal(), 0.19, 12, Math.cos(a) * 0.016, 0.03 + Math.sin(a) * 0.016)); });
  g.add(tubo([0, 0.235, 0.02], [0, 0.33, -0.03], 0.013, M.plastico(0xeef0f3)), tubo([0, 0.33, -0.03], [0, 0.37, -0.05], 0.009, M.plastico(0x2c3646)));
  [-1, 1].forEach(s => { const k = cil(0.022, 0.022, 0.012, M.plastico(0x2c3646)); k.rotation.z = PI / 2; k.position.set(s * 0.032, 0.09, -0.07); g.add(k); });
  return g;
}

export const CONSTRUTORES = {
  "almofariz": almofariz, "argola": argola, "balanca": balanca, "balao-destilacao": () => balaoRedondo(true), "balao-fundo-chato": balaoChato,
  "balao-fundo-redondo": () => balaoRedondo(false), "balao-volumetrico": balaoVolumetrico, "bastao": bastao, "bequer": bequer, "bico-bunsen": () => bicoBunsen(true),
  "bureta": bureta, "cadinho": cadinho, "capsula": capsula, "centrifuga": centrifuga, "conta-gotas": contaGotas, "dessecador": dessecador,
  "erlenmeyer": erlenmeyer, "espatula": espatula, "estante": estante, "estufa": estufa, "funil-bromo": funilBromo, "funil-buchner": funilBuchner,
  "condensador": condensador, "funil-vidro": funilVidro, "garra": garra, "kitassato": kitassato, "luvas": luvas, "manta": manta, "mascara": mascara,
  "oculos": oculos, "papel-filtro": papelFiltro, "pera": pera, "pipetador": pipetador, "pinca-madeira": pincaMadeira, "pinca-metalica": pincaMetalica,
  "pipeta-pasteur": pipetaPasteur, "pipeta-graduada": pipetaGraduada, "pipeta-volumetrica": pipetaVolumetrica, "pisseta": pisseta, "placa-petri": placaPetri,
  "proveta": proveta, "suporte": suporte, "tela": telaAquecimento, "triangulo": triangulo, "tripe": tripe, "tubo-ensaio": tuboEnsaio, "vidro-relogio": vidroRelogio,
  "termometro": termometro, "agitador": agitador, "barra-magnetica": barraMagnetica, "phmetro": phmetro, "capela": capela, "micropipeta": micropipeta,
  "jaleco": jaleco, "banho-maria": banhoMaria, "microscopio": microscopio
};
export const temModelo = id => id in CONSTRUTORES;
/* material sem modelo próprio (criado pelo administrador): a foto numa placa em pé sobre uma base,
   na altura real informada no editor (padrão 20 cm) */
/* ---------- modelo 3D gerado a partir da imagem (materiais criados ou escolhidos pelo administrador) ----------
   modelo3d: "auto" | "original" | "revolucao" | "recorte" | "placa"
   · revolucao: lê o contorno da imagem (de lado, fundo claro ou transparente) e gira em volta do eixo → peça de vidro
   · recorte:   a imagem sem o fundo, em camadas, com espessura (equipamentos que não são redondos)
   · placa:     a foto em pé sobre uma base
   Usa a imagem da Visão 2D; sem ela, a foto principal. */
export function modoModelo(m){
  const v = m && m.modelo3d;
  if (v === "original" && CONSTRUTORES[m.id]) return "original";
  if (v === "revolucao" || v === "recorte" || v === "placa") return v;
  if (CONSTRUTORES[m && m.id]) return "original";
  return m && m.categoria === "Vidrarias" ? "revolucao" : "recorte";
}
const analises = new Map();
/* lê a imagem: tira o fundo (cor dos cantos ou transparente) e mede a largura de cada linha */
function analisarImagem(url){
  if (!analises.has(url)) analises.set(url, new Promise((ok, falha) => {
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => {
      const k = Math.min(1, 360 / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
      const W = Math.max(8, Math.round((img.naturalWidth || img.width) * k)), H = Math.max(8, Math.round((img.naturalHeight || img.height) * k));
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H), px = d.data;
      const cantos = [[1, 1], [W - 2, 1], [1, H - 2], [W - 2, H - 2]].map(([x, y]) => (y * W + x) * 4);
      const transp = cantos.filter(o => px[o + 3] < 30).length >= 2;
      const bg = [0, 1, 2].map(i => cantos.reduce((t, o) => t + px[o + i], 0) / 4);
      const mask = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) {
        const o = i * 4; if (px[o + 3] < 40) continue;
        if (!transp && Math.abs(px[o] - bg[0]) + Math.abs(px[o + 1] - bg[1]) + Math.abs(px[o + 2] - bg[2]) < 54) continue;
        mask[i] = 1;
      }
      // pinta o interior de cada linha (vidro claro sobre fundo claro some no meio)
      const linhas = [];
      for (let y = 0; y < H; y++) { let l = -1, r = -1; for (let x = 0; x < W; x++) if (mask[y * W + x]) { if (l < 0) l = x; r = x; } linhas.push(l < 0 || r - l < 1 ? null : [l, r]); }
      for (let i = 0; i < W * H; i++) if (!mask[i]) px[i * 4 + 3] = 0;
      g.putImageData(d, 0, 0);
      ok({ W, H, linhas, canvas: c });
    };
    img.onerror = () => falha(new Error("Não foi possível ler a imagem do material."));
    img.src = url;
  }));
  return analises.get(url);
}
function texturaDe(canvas){ const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; return t; }
function montarRevolucao(a, h){
  const lin = a.linhas.map((v, y) => v && { y, l: v[0], r: v[1] }).filter(Boolean);
  if (lin.length < 4) return null;
  const topo = lin[0].y, fundo = lin[lin.length - 1].y, esc = h / (fundo - topo + 1);
  const meios = lin.map(v => (v.l + v.r) / 2).sort((p, q) => p - q), cx = meios[Math.floor(meios.length / 2)];
  // o lado mais estreito: braço lateral, alça ou bico de um lado só não viram disco
  const raio = new Map(lin.map(v => [v.y, Math.max(Math.min(v.r - cx, cx - v.l), 0.5)]));
  const passo = Math.max(1, Math.round((fundo - topo) / 70)), pts = [[0, 0]];
  for (let y = fundo; y >= topo; y -= passo) {
    let t = 0, n = 0; for (let k = y - 2; k <= y + 2; k++) if (raio.has(k)) { t += raio.get(k); n++; }   // suaviza
    if (n) pts.push([t / n * esc, (fundo - y) * esc]);
  }
  const g = grupo(lathe(pts, M.vidro(), 56), lathe(pts.map(([r, y]) => [r * 0.97, y]), M.borda(), 56));
  g.children[1].material = M.vidroGrosso();
  const [rTopo, yTopo] = pts[pts.length - 1];
  g.add(anel(rTopo, Math.max(0.0008, h * 0.006), M.borda(), yTopo));   // boca
  return g;
}
function montarRecorte(a, h, camadas){
  const w = h * a.W / a.H, tex = texturaDe(a.canvas), g = grupo();
  const esp = camadas > 1 ? Math.min(w, h) * 0.18 : 0;
  for (let i = 0; i < camadas; i++) {
    const borda = i > 0 && i < camadas - 1;
    const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, color: borda ? 0x9aa3ad : 0xffffff });
    const p = mesh(new THREE.PlaneGeometry(w, h), m);
    p.position.set(0, h / 2, camadas > 1 ? -esp / 2 + esp * i / (camadas - 1) : 0); g.add(p);
  }
  if (camadas === 1) { const base = cil(w * 0.4, w * 0.44, h * 0.03, M.ferro()); g.add(base); g.children[0].position.y += h * 0.03; }
  return g;
}
function modeloDaImagem(m, modo){
  const h = Math.min(3, Math.max(0.02, (+m.altura_cm || 20) / 100));
  const g = grupo(), prov = mesh(new THREE.BoxGeometry(h * 0.6, h, h * 0.6), new THREE.MeshBasicMaterial({ visible: false }));
  prov.position.y = h / 2; g.add(prov);
  const src = m.img2d || m.imagem || "sem-foto.svg";
  g.userData.pronto = analisarImagem(new URL(encodeURI(src), location.href).href).then(a => {
    const feito = modo === "revolucao" ? montarRevolucao(a, h) : montarRecorte(a, h, modo === "placa" ? 1 : 9);
    const final = feito || montarRecorte(a, h, 9);
    g.remove(prov); g.add(final);
  }).catch(() => {});
  return g;
}

/* Constrói o material em tamanho real: base em y = 0, centrado em x/z.
   Modelos gerados pela imagem ficam prontos depois (g.userData.pronto): então recentra e mede de novo. */
export function construir(id){
  const m = (window.LABQUIM_ACERVO || []).find(x => x.id === id) || { id };
  const modo = modoModelo(m);
  const interno = modo === "original" ? CONSTRUTORES[id]() : modeloDaImagem(m, modo);
  const g = new THREE.Group(); g.name = id;
  const p0 = interno.position.clone();
  const medir = () => {
    // mede sem o pai (que pode já estar na cena, movido ou em escala)
    g.remove(interno); interno.position.copy(p0); interno.updateMatrixWorld(true);
    const caixaB = new THREE.Box3().setFromObject(interno), c = caixaB.getCenter(new V3());
    g.add(interno);
    interno.position.x -= c.x; interno.position.z -= c.z; interno.position.y -= caixaB.min.y;
    const t = caixaB.getSize(new V3());
    g.userData.tamanho = { x: t.x, y: t.y, z: t.z, max: Math.max(t.x, t.y, t.z) };
  };
  medir();
  if (interno.userData.pronto) g.userData.pronto = interno.userData.pronto.then(medir);
  return g;
}
/* "≈ 9 cm de altura" */
export function medidaTxt(g){
  const t = g.userData.tamanho, cm = v => v >= 1 ? (v).toFixed(2).replace(".", ",") + " m" : Math.round(v * 100) + " cm";
  return `${cm(t.y)} de altura × ${cm(Math.max(t.x, t.z))} de largura`;
}
