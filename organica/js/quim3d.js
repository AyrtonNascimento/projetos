/* =========================================================
   Química Orgânica Interativa · da estrutura 2D para o 3D
   Usa a OpenChemLib (lib/openchemlib.js, licença BSD): gera confôrmeros a partir de dados cristalográficos e
   relaxa a geometria com o campo de força MMFF94. Também arruma o desenho 2D e reconhece a molécula (idcode).
   No site a biblioteca só é baixada quando alguém usa o construtor; o catálogo já vem calculado.
   ========================================================= */
import { preparar, aromaticos } from "./estrutura.js";

const Z = { H: 1, C: 6, N: 7, O: 8, S: 16 }, EL = { 1: "H", 6: "C", 7: "N", 8: "O", 16: "S" };
let prom = null;
/* navegador: baixa a biblioteca e os dados uma vez só */
export function carregarOCL(){
  return prom || (prom = (async () => {
    const [OCL, r] = await Promise.all([import("../lib/openchemlib.js"), fetch(new URL("../lib/openchemlib-dados.json", import.meta.url))]);
    if (!r.ok) throw new Error("não foi possível carregar os dados do modelo 3D.");
    OCL.Resources.register(await r.json());
    return OCL;
  })().catch(e => { prom = null; throw e; }));
}

/* estrutura → molécula da OpenChemLib, sem os H desenhados. mapa[k] = índice original do átomo pesado k. */
export function paraOCL(OCL, m){
  const M = new OCL.Molecule(m.atomos.length + 1, m.ligacoes.length + 1), mapa = [], novo = new Map();
  m.atomos.forEach((a, i) => { if (a.el === "H") return; const k = M.addAtom(Z[a.el]); if (a.q) M.setAtomCharge(k, a.q); M.setAtomX(k, a.x || 0); M.setAtomY(k, a.y || 0); novo.set(i, k); mapa.push(i); });
  m.ligacoes.forEach(l => { if (!novo.has(l.a) || !novo.has(l.b)) return; const b = M.addBond(novo.get(l.a), novo.get(l.b)); M.setBondOrder(b, l.ordem); });
  return { M, mapa };
}
export const idcode = (OCL, m) => { const { M } = paraOCL(OCL, m); M.stripStereoInformation(); return M.getIDCode(); };

/* coordenadas 2D bem distribuídas (ligação = 1 unidade). Devolve uma cópia da estrutura. */
export function arrumar2D(OCL, m){
  const { M, mapa } = paraOCL(OCL, m);
  M.inventCoordinates();
  const novo = { atomos: mapa.map((i, k) => ({ ...m.atomos[i], x: M.getAtomX(k), y: M.getAtomY(k) })), ligacoes: [] };
  const inv = new Map(mapa.map((i, k) => [i, k]));
  m.ligacoes.forEach(l => { if (inv.has(l.a) && inv.has(l.b)) novo.ligacoes.push({ a: inv.get(l.a), b: inv.get(l.b), ordem: l.ordem }); });
  return normalizar2D(novo);
}
export function normalizar2D(m){
  const L = m.ligacoes.map(l => Math.hypot(m.atomos[l.a].x - m.atomos[l.b].x, m.atomos[l.a].y - m.atomos[l.b].y)).filter(x => x > 1e-6).sort((a, b) => a - b);
  const k = L.length ? L[L.length >> 1] : 1, xs = m.atomos.map(a => a.x), ys = m.atomos.map(a => a.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  m.atomos.forEach(a => { a.x = +((a.x - cx) / k).toFixed(3); a.y = +((a.y - cy) / k).toFixed(3); });
  return m;
}

/* Geometria 3D de menor energia entre alguns confôrmeros. Devolve { atomos:[{el,pos,q?}], ligacoes:[{a,b,ordem,ordem_media?}] };
   os átomos pesados vêm primeiro, na mesma ordem da estrutura sem H. */
export function gerar3D(OCL, M0, { tentativas = 8, semente = 7 } = {}){
  const M = M0.getCompactCopy(), n = M.getAllAtoms();
  M.ensureHelperArrays(OCL.Molecule.cHelperParities);
  let melhor = null;
  for (let s = 0; s < tentativas; s++) {
    const c = new OCL.ConformerGenerator(semente + s).getOneConformerAsMolecule(M.getCompactCopy());
    if (!c) continue;
    let e = 0;
    try { const f = new OCL.ForceFieldMMFF94(c, OCL.ForceFieldMMFF94.MMFF94SPLUS, {}); f.minimise({ maxIts: 2000, gradTol: 1e-4 }); e = f.getTotalEnergy(); } catch (x) { e = 1e6 + s; }
    if (!melhor || e < melhor.e - 1e-3) melhor = { c, e };
  }
  if (!melhor) throw new Error("não foi possível calcular a forma 3D desta estrutura.");
  const c = melhor.c, atomos = [], ligacoes = [];
  for (let i = 0; i < c.getAllAtoms(); i++) { const q = c.getAtomCharge(i); atomos.push({ el: EL[c.getAtomicNo(i)], pos: [c.getAtomX(i), -c.getAtomY(i), -c.getAtomZ(i)], ...(q ? { q } : {}) }); }
  for (let b = 0; b < c.getAllBonds(); b++) ligacoes.push({ a: c.getBondAtom(0, b), b: c.getBondAtom(1, b), ordem: c.getBondOrder(b) });
  if (atomos.slice(0, n).some(a => a.el === "H" && n > 1)) throw new Error("ordem de átomos inesperada.");
  const mol = { atomos, ligacoes };
  marcarRessonancia(mol); alinhar(mol);
  return mol;
}
/* anel aromático e grupo nitro: ligações iguais entre si (ordem média 1,5) */
export function marcarRessonancia(mol){
  const G = preparar(mol), ar = aromaticos(G);
  mol.ligacoes.forEach(l => {
    const nitro = [[l.a, l.b], [l.b, l.a]].some(([n, o]) => G.el[n] === "N" && G.q[n] > 0 && G.el[o] === "O");
    if (nitro || ar.some(a => a.length === 6 && a.includes(l.a) && a.includes(l.b))) l.ordem_media = 1.5;
  });
}
/* centraliza e põe o maior comprimento na horizontal e a menor espessura na direção de quem olha */
function alinhar(mol){
  const P = mol.atomos.map(a => a.pos), n = P.length, c = [0, 1, 2].map(k => P.reduce((s, p) => s + p[k], 0) / n);
  P.forEach(p => p.forEach((_, k) => { p[k] -= c[k]; }));
  const cov = [0, 1, 2].map(i => [0, 1, 2].map(j => P.reduce((s, p) => s + p[i] * p[j], 0)));
  const mv = (A, v) => A.map(l => l[0] * v[0] + l[1] * v[1] + l[2] * v[2]), nz = v => { const L = Math.hypot(...v) || 1; return v.map(x => x / L); };
  const pot = (A, v, tira) => { for (let k = 0; k < 400; k++) { v = mv(A, v); if (tira) { const d = v[0] * tira[0] + v[1] * tira[1] + v[2] * tira[2]; v = v.map((x, i) => x - d * tira[i]); } if (Math.hypot(...v) < 1e-9) return null; v = nz(v); } return v; };
  const e1 = pot(cov, nz([1, 0.31, 0.17])) || [1, 0, 0];
  const perp = Math.abs(e1[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const e2 = pot(cov, nz([0.2, 1, 0.4]), e1) || nz(cruz(e1, perp)), e3 = cruz(e1, e2);
  mol.atomos.forEach(a => { const p = a.pos; a.pos = [e1, e2, e3].map(e => +(p[0] * e[0] + p[1] * e[1] + p[2] * e[2]).toFixed(4)); });
}
