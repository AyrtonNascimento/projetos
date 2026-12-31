/* =========================================================
   AzoCartas · visor 3D, o mesmo do OxiNomes e do OxiCartas
   Aproveita câmera, controles e exportação do visor do GeoMol Quest e troca o desenho da molécula:
   quatro modelos, hidrogênios, rótulos, destaque das funções, ângulos do átomo tocado e superfície.
   Distâncias em ångström (Å).
   ========================================================= */
import * as THREE from "three";
import { Visor as VisorBase } from "../../../geometriamolecular/js/visor3d.js";
import { num } from "../../../geometriamolecular/js/util.js";
import { barraCaptura } from "../../../captura.js?v=6";
import { preparar, CATEGORIAS } from "../../../organica/js/estrutura.js";
import { FUNCOES } from "./funcoes.js";
import { COR_CAT } from "../../../organica/js/desenho2d.js";

export const ESTILOS = { bolas: "Esferas e varetas", palitos: "Bastões", espaco: "Espacial", superficie: "Superfície" };
export const PADRAO = { estilo: "bolas", hidrogenios: true, rotulos: "hetero", grupos: false, angulos: true };
/* Na e K: o íon metálico dos sais de ácido carboxílico (violeta, como no padrão CPK) */
export const COR3D = { C: 0x3c444b, H: 0xe9edf0, O: 0xd93a33, N: 0x3566dd, S: 0xe3b015, Na: 0xab5cf2, K: 0x8f40d4 };
const VDW = { H: 1.2, C: 1.7, N: 1.55, O: 1.52, S: 1.8, Na: 2.27, K: 2.75 }, RAIO = { H: 0.24, C: 0.38, N: 0.37, O: 0.36, S: 0.46, Na: 0.52, K: 0.6 };
const V = a => new THREE.Vector3(...a);
const mat = (cor, x = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.45, metalness: 0.02, ...x });

function rotulo(texto, { cor = "#1b2126", fundo = "rgba(255,255,255,.9)", tam = 0.3 } = {}){
  const c = document.createElement("canvas"), g = c.getContext("2d"), f = "700 52px 'Atkinson Hyperlegible','Segoe UI',sans-serif";
  g.font = f; const w = Math.ceil(g.measureText(texto).width) + 34, h = 78; c.width = w; c.height = h;
  g.fillStyle = fundo; g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, h, 20) : g.rect(0, 0, w, h); g.fill();
  g.font = f; g.fillStyle = cor; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texto, w / 2, h / 2 + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(tam * w / h, tam, 1); s.renderOrder = 10; s.userData.extra = true; return s;
}
/* Placa com o nome da molécula e o da plataforma, para as cenas de RA e RV: aparece até no gravador de tela do aparelho.
   Devolve { tex, razao } (largura ÷ altura). */
const PLAT = "AzoCartas";
function desenharPlaca(m){
  const c = document.createElement("canvas"), g = c.getContext("2d"), F = "'Atkinson Hyperlegible','Segoe UI',sans-serif", f1 = `700 64px ${F}`, f2 = `500 38px ${F}`, sub = `${m.formula} · ${PLAT}`;
  const med = (f, s) => { g.font = f; return g.measureText(s).width; }, w = Math.ceil(Math.max(med(f1, m.nome), med(f2, sub))) + 64, h = 152; c.width = w; c.height = h;
  g.fillStyle = "#1b2126"; g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, h, 24) : g.rect(0, 0, w, h); g.fill();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = f1; g.fillText(m.nome, w / 2, 54); g.font = f2; g.fillText(sub, w / 2, 114);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return { tex, razao: w / h };
}
/* sempre de frente para quem olha; alt = altura desejada, max = largura máxima */
export function placaNome(m, alt, max){
  const { tex, razao } = desenharPlaca(m), h = Math.min(alt, max / razao), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, fog: false }));
  s.scale.set(h * razao, h, 1); s.renderOrder = 20; return s;
}
function vareta(a, b, r, m){
  const d = new THREE.Vector3().subVectors(b, a), L = d.length(), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 16, 1), m);
  c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return c;
}

/* Superfície molecular aproximada: esferas de van der Waals fundidas suavemente (tetraedros marchantes). */
const cacheSup = new WeakMap();
function superficie(mol, at){
  const chave = at.length; const guardada = cacheSup.get(mol); if (guardada && guardada.chave === chave) return guardada.geo;
  const P = at.map(i => mol.atomos[i].pos), R = at.map(i => VDW[mol.atomos[i].el]), K = 5.5;
  const ini = [0, 1, 2].map(k => Math.min(...P.map(p => p[k])) - 2.4), fim = [0, 1, 2].map(k => Math.max(...P.map(p => p[k])) + 2.4);
  const passo = Math.max(0.26, Math.cbrt((fim[0] - ini[0]) * (fim[1] - ini[1]) * (fim[2] - ini[2]) / 90000)), N = [0, 1, 2].map(k => Math.ceil((fim[k] - ini[k]) / passo) + 1);
  const campo = (x, y, z) => { let s = 0; for (let i = 0; i < P.length; i++) s += Math.exp(-K * (Math.hypot(x - P[i][0], y - P[i][1], z - P[i][2]) - R[i])); return -Math.log(s + 1e-30) / K; };
  const val = new Float32Array(N[0] * N[1] * N[2]), id = (i, j, k) => (k * N[1] + j) * N[0] + i, xyz = (i, j, k) => [ini[0] + i * passo, ini[1] + j * passo, ini[2] + k * passo];
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) val[id(i, j, k)] = campo(...xyz(i, j, k));
  const pos = [], idx = [], mapa = new Map(), T = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]], C = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  const vert = (a, pa, va, b, pb, vb) => { const ch = a < b ? a + "_" + b : b + "_" + a; let v = mapa.get(ch); if (v === undefined) { const t = va / (va - vb); v = pos.length / 3; pos.push(pa[0] + t * (pb[0] - pa[0]), pa[1] + t * (pb[1] - pa[1]), pa[2] + t * (pb[2] - pa[2])); mapa.set(ch, v); } return v; };
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) {
    const q = C.map(c => [i + c[0], j + c[1], k + c[2]]), n = q.map(c => id(...c)), w = n.map(x => val[x]);
    if (w.every(x => x > 0) || w.every(x => x <= 0)) continue;
    for (const t of T) {
      const d = t.filter(x => w[x] <= 0), f = t.filter(x => w[x] > 0); if (!d.length || !f.length) continue;
      const E = (a, b) => vert(n[a], xyz(...q[a]), w[a], n[b], xyz(...q[b]), w[b]);
      if (d.length === 1) idx.push(E(d[0], f[0]), E(d[0], f[1]), E(d[0], f[2]));
      else if (d.length === 3) idx.push(E(f[0], d[0]), E(f[0], d[1]), E(f[0], d[2]));
      else { const a = E(d[0], f[0]), b = E(d[0], f[1]), c = E(d[1], f[1]), e = E(d[1], f[0]); idx.push(a, b, c, a, c, e); }
    }
  }
  // normal e cor calculadas pelo campo e pelo átomo mais próximo
  const nor = [], cor = [], h = 0.04, c3 = new THREE.Color();
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], g = [campo(x + h, y, z) - campo(x - h, y, z), campo(x, y + h, z) - campo(x, y - h, z), campo(x, y, z + h) - campo(x, y, z - h)], L = Math.hypot(...g) || 1;
    nor.push(...g.map(v => v / L));
    let m = 0, md = 1e9; P.forEach((p, a) => { const d = Math.hypot(x - p[0], y - p[1], z - p[2]) - R[a]; if (d < md) { md = d; m = a; } });
    c3.set(mol.atomos[at[m]].el === "C" ? 0x8a949c : COR3D[mol.atomos[at[m]].el]); cor.push(c3.r, c3.g, c3.b);
  }
  // todas as faces viradas para fora
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], u = [0, 1, 2].map(k => pos[b + k] - pos[a + k]), w = [0, 1, 2].map(k => pos[c + k] - pos[a + k]);
    if ((u[1] * w[2] - u[2] * w[1]) * nor[a] + (u[2] * w[0] - u[0] * w[2]) * nor[a + 1] + (u[0] * w[1] - u[1] * w[0]) * nor[a + 2] < 0) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(cor, 3)); geo.setIndex(idx);
  cacheSup.set(mol, { chave, geo }); return geo;
}

/* Grupo 3D de uma molécula. sel = átomo tocado (mostra os ângulos dele). extras:false tira rótulos (exportação). */
export function construirGrupo(mol, opcoes = {}, { sel = null, extras = true } = {}){
  const o = { ...PADRAO, ...opcoes }, g = new THREE.Group(), G = preparar(mol);
  const vis = mol.atomos.map((a, i) => i).filter(i => o.hidrogenios || mol.atomos[i].el !== "H"), eVis = new Set(vis);
  const bast = o.estilo === "palitos", esp = o.estilo === "espaco", sup = o.estilo === "superficie", mats = {};
  const fr = Math.min(1.8, Math.max(1, Math.max(...mol.atomos.map(a => Math.hypot(...a.pos))) / 3)); // símbolos maiores em moléculas maiores
  const md = el => mats[el] || (mats[el] = mat(COR3D[el]));
  const raio = i => bast || sup ? 0.17 : esp ? VDW[mol.atomos[i].el] : RAIO[mol.atomos[i].el];
  vis.forEach(i => {
    const a = mol.atomos[i], m = new THREE.Mesh(new THREE.SphereGeometry(raio(i), 32, 22), md(a.el));
    m.position.copy(V(a.pos)); m.userData.atomo = i; g.add(m);
    if (!extras || o.rotulos === "nenhum" || (o.rotulos === "hetero" && (a.el === "C" || a.el === "H"))) return;
    const s = rotulo(a.el + (a.q ? (a.q > 0 ? "⁺" : "⁻") : ""), { tam: (a.el === "H" ? 0.24 : 0.32) * fr });
    s.position.copy(V(a.pos)).add(new THREE.Vector3(0, raio(i) + 0.2 * fr + 0.04, 0)); g.add(s);
  });
  if (!esp) mol.ligacoes.forEach((l, k) => {
    if (!eVis.has(l.a) || !eVis.has(l.b)) return;
    const A = V(mol.atomos[l.a].pos), B = V(mol.atomos[l.b].pos), eixo = B.clone().sub(A).normalize(), meio = A.clone().add(B).multiplyScalar(0.5);
    const viz = G.viz[l.a].find(x => x.j !== l.b) || G.viz[l.b].find(x => x.j !== l.a);
    let lado = viz ? V(mol.atomos[viz.j].pos).sub(A) : new THREE.Vector3(0, 1, 0); lado.addScaledVector(eixo, -lado.dot(eixo));
    if (lado.length() < 1e-3) { lado = Math.abs(eixo.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0); lado.addScaledVector(eixo, -lado.dot(eixo)); } lado.normalize();
    const mA = md(mol.atomos[l.a].el), mB = md(mol.atomos[l.b].el), r = bast || sup ? 0.17 : 0.1;
    const barra = (d, r, pontilhada) => {
      const p = [A, B, meio].map(q => q.clone().addScaledVector(lado, d)), add = (x, y, m) => { const c = vareta(x, y, r, m); c.userData.ligacao = k; g.add(c); };
      if (!pontilhada) { add(p[0], p[2], mA); add(p[2], p[1], mB); return; }
      for (let t = 0; t < 6; t++) add(p[0].clone().lerp(p[1], (t + 0.2) / 6), p[0].clone().lerp(p[1], (t + 0.72) / 6), t < 3 ? mA : mB);
    };
    if (bast || sup) { // bastões: duplas e triplas mais finas, lado a lado
      if (l.ordem === 1) barra(0, r); else if (l.ordem === 3) [-0.2, 0, 0.2].forEach(d => barra(d, 0.075)); else { barra(-0.12, 0.095); barra(0.12, 0.095, !!l.ordem_media); }
    } else if (l.ordem_media) { barra(-0.1, 0.075); barra(0.12, 0.055, true); }
    else if (l.ordem === 1) barra(0, r); else if (l.ordem === 2) { barra(-0.12, 0.075); barra(0.12, 0.075); } else [-0.19, 0, 0.19].forEach(d => barra(d, 0.06));
  });
  if (sup) {
    const geo = superficie(mol, vis);
    // primeiro só a profundidade, depois a cor: mostra só a face da frente, sem as paredes de dentro
    const p = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false })); p.renderOrder = 1;
    const s = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.62, roughness: 0.35, depthFunc: THREE.LessEqualDepth })); s.renderOrder = 2;
    [p, s].forEach(x => { x.userData.sup = true; g.add(x); });
  }
  if (o.grupos && mol.funcoes) mol.funcoes.forEach(f => {
    if (!f.f && !f.texto) return; // sem nome de função (ureia, carbonatos): destaca em cinza, com o que é
    const cor = f.f ? COR_CAT[FUNCOES[f.f].cat] : "#5d6870", m = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.26, depthWrite: false }), c = new THREE.Vector3();
    f.atomos.forEach(i => { const p = V(mol.atomos[i].pos), e = new THREE.Mesh(new THREE.SphereGeometry(raio(i) + 0.2, 24, 16), m); e.position.copy(p); e.userData.sup = true; g.add(e); c.add(p); });
    if (!extras) return;
    c.multiplyScalar(1 / f.atomos.length);
    const fora = c.length() > 0.3 ? c.clone().normalize() : new THREE.Vector3(0, 1, 0), s = rotulo(f.f ? FUNCOES[f.f].nome : f.texto[0].toUpperCase() + f.texto.slice(1), { cor: "#fff", fundo: cor, tam: 0.36 * fr });
    s.position.copy(c).addScaledVector(fora, 1.15).add(new THREE.Vector3(0, 0.35, 0)); g.add(s);
  });
  if (extras && o.angulos && sel !== null && eVis.has(sel)) angulosDe(mol, sel, G).filter(a => eVis.has(a.i) && eVis.has(a.j)).slice(0, 3).forEach((a, n) => {
    const C = V(mol.atomos[sel].pos), u = V(mol.atomos[a.i].pos).sub(C).normalize(), w = V(mol.atomos[a.j].pos).sub(C).normalize(), r = (esp ? VDW[mol.atomos[sel].el] : 0.5) + 0.14 + n * 0.1, pts = [];
    const q = new THREE.Quaternion().setFromUnitVectors(u, w), um = new THREE.Quaternion();
    for (let t = 0; t <= 24; t++) pts.push(u.clone().applyQuaternion(um.clone().slerp(q, t / 24)).multiplyScalar(r).add(C));
    const L = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x0b6b4f, depthTest: false })); L.renderOrder = 9; L.userData.extra = true; g.add(L);
    const s = rotulo(num(a.grau, 0) + "°", { cor: "#fff", fundo: "#0b6b4f", tam: 0.28 }); s.position.copy(pts[12].clone().sub(C).multiplyScalar(1 + 0.42 / r).add(C)); g.add(s);
  });
  return g;
}
/* ângulos em volta de um átomo; valores parecidos aparecem uma vez só */
export function angulosDe(mol, i, G = preparar(mol)){
  const v = G.viz[i].map(x => x.j), C = V(mol.atomos[i].pos), out = [];
  for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) {
    const grau = V(mol.atomos[v[a]].pos).sub(C).angleTo(V(mol.atomos[v[b]].pos).sub(C)) * 180 / Math.PI, par = [G.el[v[a]], G.el[v[b]]].sort().join("");
    if (!out.some(o => o.par === par && Math.abs(o.grau - grau) < 2.5)) out.push({ i: v[a], j: v[b], par, grau });
  }
  const peso = p => (p.match(/H/g) || []).length; return out.sort((a, b) => peso(a.par) - peso(b.par));
}

export const descricao = m => `${m.nome}, fórmula ${m.formula}. ` + (m.funcoes && m.funcoes.length ? `Funções: ${[...new Set(m.funcoes.filter(f => f.f).map(f => FUNCOES[f.f].nome.toLowerCase()))].join(", ") || "nenhuma das estudadas"}. ` : "Sem grupo funcional com O, N ou S. ")
  + (m.cadeia ? `Cadeia ${m.cadeia.join(", ")}. ` : "") + (m.iupac ? `Nome sistemático: ${m.iupac}.` : "");

export class Visor extends VisorBase {
  constructor(el, op){ super(el, op); this.opcoes = { ...PADRAO }; this.sel = null;
    this.etq = document.createElement("p"); this.etq.className = "nome3d"; this.etq.setAttribute("aria-hidden", "true"); el.appendChild(this.etq); }
  mostrar(mol, opcoes){
    if (opcoes) Object.assign(this.opcoes, opcoes);
    this.mol = mol; this.sel = null; this.pivo.rotation.set(0, 0, 0); this.reconstruir();
    this.etq.textContent = ""; const b = document.createElement("b"); b.textContent = mol.nome; this.etq.append(b, " " + mol.formula);
    this.renderer.domElement.setAttribute("aria-label", "Modelo 3D. " + descricao(mol) + " Use as setas para girar, + e − para aproximar e R para voltar à vista inicial.");
  }
  reconstruir(){
    limpar(this.pivo); if (!this.mol) return;
    this.grupo = construirGrupo(this.mol, this.opcoes, { sel: this.sel }); this.pivo.add(this.grupo);
    const alvo = this.sel !== null && this.grupo.children.find(o => o.userData.atomo === this.sel); // casca verde em volta do átomo tocado, sem mudar a cor dele
    if (alvo) { const c = new THREE.Mesh(new THREE.SphereGeometry(alvo.geometry.parameters.radius * 1.05 + 0.09, 32, 22), new THREE.MeshBasicMaterial({ color: 0x0b9c72, transparent: true, opacity: 0.55, side: THREE.BackSide })); c.position.copy(alvo.position); this.grupo.add(c); }
  }
  selecionar(i){ this.sel = i; this.reconstruir(); }
  enquadrar(){
    const r = Math.max(2, ...this.mol.atomos.map(a => Math.hypot(...a.pos) + (["espaco", "superficie"].includes(this.opcoes.estilo) ? 1.7 : 0.7)));
    const meio = Math.tan(this.camera.fov * Math.PI / 360), d = r / meio / Math.min(1, this.camera.aspect) * 1.1, y = -0.13 * d * meio; // a molécula fica um pouco acima do meio, para não encostar no nome
    this.camera.position.set(0.12 * d, 0.16 * d + y, d); this.camera.lookAt(0, y, 0);
    if (this.controles) { this.controles.maxDistance = Math.max(30, d * 2); this.controles.target.set(0, y, 0); this.controles.update(); }
  }
  _clique(){
    const ray = new THREE.Raycaster(), p = new THREE.Vector2(), c = this.renderer.domElement; let ini = null;
    c.addEventListener("pointerdown", e => { ini = [e.clientX, e.clientY]; });
    c.addEventListener("pointerup", e => {
      if (!ini || !this.aoTocar || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 7) return;
      const r = c.getBoundingClientRect(); p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(p, this.camera);
      const h = ray.intersectObjects(this.pivo.children, true).find(x => x.object.userData.atomo !== undefined || x.object.userData.ligacao !== undefined);
      this.aoTocar(h ? h.object.userData : null);
    });
  }
  grupoExportavel(escala = 1){
    const g = construirGrupo(this.mol, { ...this.opcoes, grupos: false, estilo: this.opcoes.estilo === "superficie" ? "bolas" : this.opcoes.estilo }, { extras: false });
    // nome em pé atrás da molécula, nas duas faces (o visualizador do iPhone não mostra textos da página)
    const { tex, razao } = desenharPlaca(this.mol), h = Math.min(1.5, 9 / razao), y = Math.max(...this.mol.atomos.map(a => a.pos[1])) + 1.3 + h / 2;
    [0, Math.PI].forEach(r => { const p = new THREE.Mesh(new THREE.PlaneGeometry(h * razao, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); p.position.set(0, y, r ? -0.01 : 0.01); p.rotation.y = r; g.add(p); });
    g.scale.setScalar(escala); g.updateMatrixWorld(true); return g;
  }
}
export function limpar(grupo){
  grupo.traverse(o => { if (o.geometry && !o.userData.sup) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  grupo.clear();
}
/* texto da faixa da foto e do vídeo */
export const legendaDe = ms => ms.length ? { titulo: ms.map(m => m.nome).join(" e "), sub: ms.length > 1 ? ms.map(m => m.formula).join(" e ") : [ms[0].formula, ms[0].iupac !== ms[0].nome.toLowerCase() && ms[0].iupac].filter(Boolean).join(" · ") } : { titulo: "" };
export const MARCA = "AzoCartas · GEPTEC/IFAL";
export const capturarVisor = (onde, visor, nome, video = () => null) => barraCaptura(onde, () => ({ canvas: visor.renderer.domElement, renderer: visor.renderer, camera: visor.camera, video: video(), fundo: ["#ffffff", "#dfe5e9"] }), nome, { marca: MARCA, legenda: () => visor.mol && legendaDe([visor.mol]) });
export { CATEGORIAS };
