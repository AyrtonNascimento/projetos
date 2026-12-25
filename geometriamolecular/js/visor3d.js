/* =========================================================
   GeoMol Quest · visor 3D (Three.js)
   Átomos, ligações (simples, duplas, triplas e ressonância), pares isolados,
   ângulos (ideal × experimental), poliedros da geometria eletrônica e molecular,
   vetores de polaridade, animação da repulsão e exportação (GLB, USDZ, STL).
   Unidade das coordenadas: ångström (Å).
   ========================================================= */
import * as THREE from "three";
import { OrbitControls } from "../vendor/three/addons/controls/OrbitControls.js";
import { corElemento, raioCov, EL } from "./quimica.js";
import { v, perpendicular, angulosRepresentativos, simuladorRepulsao, sementeVSEPR } from "./vsepr.js";
import { num, semMovimento } from "./util.js";

export const OPCOES_PADRAO = {
  pares: true,            // pares isolados do átomo central
  paresTerminais: false,  // pares isolados dos átomos ligados
  angulos: "ambos",       // false | "medido" | "ideal" | "ambos"
  rotulos: true,
  poliedro: "nenhum",     // "nenhum" | "eletronico" | "molecular"
  dipolo: false,
  estilo: "bolas"         // "bolas" | "palitos" | "espaco"
};
const COR_PAR = 0xb48cff, COR_ARCO = 0xffd166, COR_ELET = 0x37d5ff, COR_MOL = 0xff7ad9, COR_DIP = 0xff5d5d;

const raioVisual = (el, estilo) => {
  const r = EL[el] ? raioCov(el) : 0.75;
  if (estilo === "palitos") return 0.16;
  if (estilo === "espaco") return 0.55 + 0.75 * r;
  return 0.2 + 0.3 * r;
};

/* ---------- rótulos (sprites com texto) ---------- */
function rotulo(texto, { cor = "#ffffff", fundo = "rgba(8,14,32,.78)", tamanho = 0.32 } = {}){
  const c = document.createElement("canvas"), g = c.getContext("2d");
  const fonte = "700 56px 'Segoe UI', system-ui, sans-serif";
  g.font = fonte;
  const w = Math.ceil(g.measureText(texto).width) + 36, h = 84;
  c.width = w; c.height = h;
  g.font = fonte;
  g.fillStyle = fundo;
  const r = 22; g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.fill();
  g.fillStyle = cor; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texto, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(tamanho * w / h, tamanho, 1);
  s.renderOrder = 10;
  s.userData.rotulo = texto;
  return s;
}

const V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
const mat = (cor, extra = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.42, metalness: 0.05, ...extra });

function cilindro(a, b, raio, material){
  const A = V3(a), B = V3(b), d = new THREE.Vector3().subVectors(B, A), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(raio, raio, L, 18, 1), material);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
function seta(origem, vetor, cor, raio = 0.045){
  const g = new THREE.Group();
  const L = v.len(vetor); if (L < 1e-6) return g;
  const dir = v.norm(vetor), ponta = Math.min(0.32, L * 0.4);
  const fimHaste = v.add(origem, v.mul(dir, L - ponta));
  const m = mat(cor, { emissive: cor, emissiveIntensity: 0.35 });
  g.add(cilindro(origem, fimHaste, raio, m));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(raio * 2.6, ponta, 18), m);
  cone.position.copy(V3(v.add(fimHaste, v.mul(dir, ponta / 2))));
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V3(dir));
  g.add(cone);
  // cruz na cauda (convenção química: a cauda com "+" fica no lado δ+)
  const p = perpendicular(dir);
  g.add(cilindro(v.add(v.add(origem, v.mul(dir, 0.12)), v.mul(p, -0.12)), v.add(v.add(origem, v.mul(dir, 0.12)), v.mul(p, 0.12)), raio * 0.8, m));
  return g;
}

/* Lobo de par isolado: elipsoide translúcido com os dois elétrons (pontos). */
function lobo(origem, dir, eletrons = 2, escala = 1){
  const g = new THREE.Group();
  const d = v.norm(dir);
  const corpo = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 18),
    mat(COR_PAR, { transparent: true, opacity: 0.42, emissive: COR_PAR, emissiveIntensity: 0.25, depthWrite: false }));
  corpo.scale.set(0.27 * escala, 0.5 * escala, 0.27 * escala);
  corpo.position.copy(V3(v.add(origem, v.mul(d, 0.55 * escala))));
  corpo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V3(d));
  corpo.userData.par = true;
  g.add(corpo);
  const p = perpendicular(d);
  const pm = mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  for (let k = 0; k < eletrons; k++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.055 * Math.max(escala, 0.8), 12, 8), pm);
    const off = eletrons === 1 ? 0 : (k ? 0.09 : -0.09);
    s.position.copy(V3(v.add(v.add(origem, v.mul(d, 0.72 * escala)), v.mul(p, off * escala))));
    g.add(s);
  }
  return g;
}

/* Arco do ângulo entre duas direções (raio r, centrado em c). */
function pontosArco(c, a, b, r, n = 32){
  a = v.norm(a); b = v.norm(b);
  const th = Math.acos(Math.max(-1, Math.min(1, v.dot(a, b))));
  let eixo = v.cross(a, b);
  if (v.len(eixo) < 1e-4) eixo = perpendicular(a);
  eixo = v.norm(eixo);
  const rot = (x, t) => { // Rodrigues
    const ct = Math.cos(t), st = Math.sin(t);
    return v.add(v.add(v.mul(x, ct), v.mul(v.cross(eixo, x), st)), v.mul(eixo, v.dot(eixo, x) * (1 - ct)));
  };
  const out = [];
  for (let i = 0; i <= n; i++) out.push(v.add(c, v.mul(rot(a, th * i / n), r)));
  return { pontos: out, meio: v.add(c, v.mul(rot(a, th / 2), r * (th > 2.6 ? 1.9 : 1.32))) };
}

/* Casco convexo por força bruta (até 9 pontos): faces poligonais + arestas. */
export function casco(P){
  const n = P.length, eps = 1e-3, planos = new Map();
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    let N = v.cross(v.sub(P[j], P[i]), v.sub(P[k], P[i]));
    if (v.len(N) < 1e-6) continue;
    N = v.norm(N);
    const d = v.dot(N, P[i]);
    let pos = 0, neg = 0;
    for (let m = 0; m < n; m++) { const s = v.dot(N, P[m]) - d; if (s > eps) pos++; else if (s < -eps) neg++; }
    if (pos && neg) continue;
    const sinal = pos ? -1 : 1; // normal para fora
    const Nn = v.mul(N, sinal), dn = d * sinal;
    const chave = (pos || neg) ? Nn.map(x => x.toFixed(2)).join(",") + "|" + dn.toFixed(2)
                               : Nn.map(x => Math.abs(x).toFixed(2)).join(",") + "|" + Math.abs(dn).toFixed(2);
    if (!planos.has(chave)) planos.set(chave, { N: Nn, idx: new Set() });
    const pl = planos.get(chave);
    for (let m = 0; m < n; m++) if (Math.abs(v.dot(N, P[m]) - d) <= eps) pl.idx.add(m);
  }
  const faces = [], arestas = new Set();
  for (const { N, idx } of planos.values()) {
    const ids = [...idx];
    const c = ids.reduce((s, i) => v.add(s, P[i]), [0, 0, 0]).map(x => x / ids.length);
    const u = v.norm(v.sub(P[ids[0]], c)), w = v.cross(N, u);
    ids.sort((a, b) => Math.atan2(v.dot(v.sub(P[a], c), w), v.dot(v.sub(P[a], c), u)) - Math.atan2(v.dot(v.sub(P[b], c), w), v.dot(v.sub(P[b], c), u)));
    faces.push(ids);
    ids.forEach((a, t) => { const b = ids[(t + 1) % ids.length]; arestas.add(a < b ? a + "-" + b : b + "-" + a); });
  }
  if (!faces.length && n >= 2) { // colinear: liga os extremos
    let melhor = [0, 1], dm = -1;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const d = v.len(v.sub(P[i], P[j])); if (d > dm) { dm = d; melhor = [i, j]; } }
    arestas.add(melhor.join("-"));
  }
  return { faces, arestas: [...arestas].map(s => s.split("-").map(Number)) };
}

function poliedro(pontos, cor){
  const g = new THREE.Group();
  const { faces, arestas } = casco(pontos);
  const pos = [];
  faces.forEach(f => { for (let t = 1; t < f.length - 1; t++) [f[0], f[t], f[t + 1]].forEach(i => pos.push(...pontos[i])); });
  if (pos.length) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })));
  }
  const lp = [];
  arestas.forEach(([a, b]) => lp.push(...pontos[a], ...pontos[b]));
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
  const linhas = new THREE.LineSegments(lg, new THREE.LineDashedMaterial({ color: cor, dashSize: 0.12, gapSize: 0.07, transparent: true, opacity: 0.95 }));
  linhas.computeLineDistances();
  g.add(linhas);
  g.userData.decorativo = true;
  return g;
}

/* ---------- vizinhos e direções ---------- */
function vizinhos(mol, i){
  const out = [];
  mol.ligacoes.forEach(l => { if (l.a === i) out.push(l.b); else if (l.b === i) out.push(l.a); });
  return out;
}
const indicesCentros = mol => (mol.centros && mol.centros.length) ? mol.centros.map(c => c.atomo) : mol.atomos.map((a, i) => a.central ? i : -1).filter(i => i >= 0);

/* Momento de dipolo qualitativo: soma dos dipolos de ligação (aponta para o átomo mais eletronegativo) + pares isolados. */
export function vetorDipolo(mol){
  let soma = [0, 0, 0];
  const ligs = [];
  mol.ligacoes.forEach(l => {
    const A = mol.atomos[l.a], B = mol.atomos[l.b];
    const d = (EL[B.el]?.en ?? 2.5) - (EL[A.el]?.en ?? 2.5);
    const u = v.norm(v.sub(B.pos, A.pos));
    const vet = v.mul(u, d);
    soma = v.add(soma, vet);
    ligs.push({ de: d >= 0 ? A.pos : B.pos, para: d >= 0 ? B.pos : A.pos, delta: Math.abs(d) });
  });
  (mol.pares_isolados || []).forEach(p => { if (mol.atomos[p.atomo].central) soma = v.add(soma, v.mul(v.norm(p.dir), 0.5 * (p.eletrons / 2))); });
  return { soma, ligs };
}

/* ---------- grupo 3D de uma molécula ---------- */
export function construirGrupo(mol, opcoes = {}){
  const o = { ...OPCOES_PADRAO, ...opcoes };
  const g = new THREE.Group();
  g.name = "molecula";
  const raio = mol.atomos.map(a => raioVisual(a.el, o.estilo));
  const raioLig = o.estilo === "palitos" ? 0.16 : 0.085;
  const matCache = {};
  const matDe = el => matCache[el] || (matCache[el] = mat(corElemento(el)));

  // átomos
  mol.atomos.forEach((a, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(raio[i], 36, 24), matDe(a.el));
    m.position.copy(V3(a.pos));
    m.userData.atomo = i;
    m.name = "atomo-" + i;
    g.add(m);
    if (o.rotulos) {
      const fc = a.fc ? (a.fc > 0 ? "+" : "−") + (Math.abs(a.fc) > 1 ? Math.abs(a.fc) : "") : "";
      const s = rotulo(a.el + (fc ? " " + fc : ""), { tamanho: 0.26 });
      s.position.copy(V3(a.pos)).add(new THREE.Vector3(0, raio[i] + 0.2, 0));
      s.userData.decorativo = true;
      g.add(s);
    }
  });

  // ligações
  if (o.estilo !== "espaco") mol.ligacoes.forEach(l => {
    const A = mol.atomos[l.a].pos, B = mol.atomos[l.b].pos;
    const eixo = v.norm(v.sub(B, A));
    let off;
    const outro = vizinhos(mol, l.a).find(k => k !== l.b) ?? vizinhos(mol, l.b).find(k => k !== l.a);
    if (outro !== undefined) { const n = v.cross(eixo, v.sub(mol.atomos[outro].pos, A)); off = v.len(n) > 1e-4 ? v.norm(v.cross(n, eixo)) : perpendicular(eixo); }
    else off = perpendicular(eixo);
    const mA = matDe(mol.atomos[l.a].el), mB = matDe(mol.atomos[l.b].el);
    const meio = v.mul(v.add(A, B), 0.5);
    const barra = (desl, r, tracejada = false) => {
      const a = v.add(A, v.mul(off, desl)), b = v.add(B, v.mul(off, desl)), m = v.add(meio, v.mul(off, desl));
      if (!tracejada) { g.add(cilindro(a, m, r, mA)); g.add(cilindro(m, b, r, mB)); return; }
      const N = 7;
      for (let k = 0; k < N; k++) {
        const t0 = (k + 0.15) / N, t1 = (k + 0.75) / N;
        const p0 = v.add(a, v.mul(v.sub(b, a), t0)), p1 = v.add(a, v.mul(v.sub(b, a), t1));
        g.add(cilindro(p0, p1, r, t1 < 0.5 ? mA : mB));
      }
    };
    const d = o.estilo === "palitos" ? 0.2 : 0.11;
    if (l.ordem_media && l.ordem_media % 1 !== 0) { barra(-d / 2, raioLig * 0.85); barra(d / 2, raioLig * 0.6, true); }
    else if (l.ordem >= 3) { barra(0, raioLig * 0.8); barra(-d * 1.25, raioLig * 0.7); barra(d * 1.25, raioLig * 0.7); }
    else if (l.ordem === 2) { barra(-d / 1.4, raioLig * 0.85); barra(d / 1.4, raioLig * 0.85); }
    else barra(0, raioLig);
  });

  // pares isolados
  (mol.pares_isolados || []).forEach(p => {
    const a = mol.atomos[p.atomo];
    if (a.central && !o.pares) return;
    if (!a.central && !o.paresTerminais) return;
    const ori = v.add(a.pos, v.mul(v.norm(p.dir), a.central ? raio[p.atomo] * 0.55 : raio[p.atomo] * 0.75));
    const l = lobo(ori, p.dir, p.eletrons, a.central ? 1 : 0.55);
    l.userData.par = true;
    g.add(l);
    if (a.central && o.rotulos) {
      const s = rotulo(p.eletrons === 1 ? "e⁻" : "E", { cor: "#e9dcff", fundo: "rgba(60,30,110,.85)", tamanho: 0.22 });
      s.position.copy(V3(v.add(ori, v.mul(v.norm(p.dir), 1.0))));
      s.userData.decorativo = true;
      g.add(s);
    }
  });

  const centros = indicesCentros(mol);

  // ângulos
  if (o.angulos) {
    const usados = [];
    centros.forEach(c => {
      const viz = vizinhos(mol, c);
      if (viz.length < 2) return;
      const C = mol.atomos[c].pos;
      const dirs = viz.map(k => v.sub(mol.atomos[k].pos, C));
      angulosRepresentativos(dirs).slice(0, 3).forEach(r => {
        const medido = r.valor;
        if (usados.some(u => Math.abs(u - medido) < 1.5) && centros.length > 1) return;
        usados.push(medido);
        const ref = (mol.angulos || []).reduce((best, x) => {
          const alvo = x.experimental ?? x.ideal;
          const dd = Math.abs(alvo - medido);
          return dd < 2.6 && (!best || dd < best.dd) ? { ...x, dd } : best;
        }, null);
        const ideal = ref ? ref.ideal : null;
        const arco = pontosArco(C, dirs[r.i], dirs[r.j], 0.62);
        const geo = new THREE.BufferGeometry().setFromPoints(arco.pontos.map(V3));
        const linha = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: COR_ARCO }));
        linha.userData.decorativo = true;
        g.add(linha);
        let txt;
        const real = ref && ref.experimental != null;
        if (o.angulos === "ideal") txt = num(ideal ?? medido, 1) + "° ideal";
        else if (o.angulos === "medido") txt = num(medido, 1) + "°" + (real ? " real" : "");
        else txt = real ? `${num(ref.experimental, 1)}° real · ${num(ideal, 1)}° ideal` : num(medido, 1) + "°";
        const s = rotulo(txt, { cor: "#ffe7a3", fundo: "rgba(40,30,4,.85)", tamanho: 0.2 });
        s.position.copy(V3(arco.meio));
        s.userData.decorativo = true;
        g.add(s);
      });
    });
  }

  // poliedros (geometria eletrônica: ligantes + pares isolados; molecular: só os átomos, com o átomo central)
  if (o.poliedro && o.poliedro !== "nenhum") centros.forEach(c => {
    const C = mol.atomos[c].pos;
    const viz = vizinhos(mol, c);
    const L = viz.map(k => v.len(v.sub(mol.atomos[k].pos, C)));
    const media = L.reduce((s, x) => s + x, 0) / (L.length || 1);
    let pts = viz.map(k => mol.atomos[k].pos);
    if (o.poliedro === "eletronico") {
      const pares = (mol.pares_isolados || []).filter(p => p.atomo === c).map(p => v.add(C, v.mul(v.norm(p.dir), media)));
      pts = [...pts, ...pares];
      if (pts.length < 3) return g.add(poliedro([...pts], COR_ELET));
    } else pts = [...pts, C];
    g.add(poliedro(pts, o.poliedro === "eletronico" ? COR_ELET : COR_MOL));
  });

  // polaridade
  if (o.dipolo) {
    const { soma, ligs } = vetorDipolo(mol);
    ligs.forEach(l => {
      if (l.delta < 0.05) return;
      const u = v.norm(v.sub(l.para, l.de)), L = v.len(v.sub(l.para, l.de));
      const base = v.add(l.de, v.add(v.mul(u, L * 0.2), v.mul(perpendicular(u), 0)));
      const s = seta(v.add(base, v.mul(perpendicular(u), 0.0)), v.mul(u, Math.max(0.35, L * 0.55)), 0xffa24d, 0.025);
      s.userData.decorativo = true;
      g.add(s);
    });
    const polar = mol.polaridade ? mol.polaridade.polar : null;
    if (polar === true && v.len(soma) > 0.05) {
      const ctr = centros.length ? mol.atomos[centros[0]].pos : [0, 0, 0];
      const dir = v.norm(soma);
      const s = seta(v.add(ctr, v.mul(dir, -0.9)), v.mul(dir, 2.1), COR_DIP, 0.06);
      s.userData.decorativo = true; s.userData.dipolo = true;
      g.add(s);
    }
  }
  return g;
}

/* Molécula genérica a partir de um tipo AXnEm (biblioteca de geometrias). */
export function molDeTipo(tipo, { el = "A", lig = "X", L = 1.55, nomeForma = "" } = {}){
  const atomos = [{ el, pos: [0, 0, 0], central: true, pares: tipo.E }];
  const ligacoes = [], pares_isolados = [];
  tipo.ligantes.forEach((d, i) => { atomos.push({ el: lig, pos: v.mul(v.norm(d), L), central: false, pares: 0 }); ligacoes.push({ a: 0, b: i + 1, ordem: 1 }); });
  tipo.pares.forEach(d => pares_isolados.push({ atomo: 0, dir: v.norm(d), eletrons: 2 }));
  const geo_molecular = { id: "tipo", nome: nomeForma || tipo.axe };
  return { id: "tipo", formula: tipo.axe, nome: `Modelo genérico ${tipo.axe}`, atomos, ligacoes, pares_isolados, angulos: [], axe: tipo.axe,
           geo_eletronica: tipo.geo_eletronica || null, geo_molecular, centros: [{ atomo: 0, n: tipo.n, E: tipo.E, axe: tipo.axe, geo_molecular }] };
}

/* Descrição em texto (alternativa ao 3D para leitores de tela e para quem não usa 3D). */
export function descricao(mol){
  if (!mol) return "";
  const c = mol.centros && mol.centros[0];
  const partes = [`${mol.nome} (${mol.formula}).`];
  if (mol.multicentro) partes.push(`Molécula com ${mol.centros.length} átomos centrais; cada um é analisado separadamente.`);
  if (c && !mol.multicentro && mol.geo_molecular) {
    const central = mol.atomos[c.atomo].el;
    partes.push(`Átomo central ${central}, com ${c.n} átomo${c.n > 1 ? "s" : ""} ligado${c.n > 1 ? "s" : ""} e ${c.E ? c.E + (c.E > 1 ? " pares isolados" : " par isolado") : "nenhum par isolado"}${c.radical ? " e um elétron desemparelhado" : ""}: notação ${mol.axe}.`);
    partes.push(`Geometria eletrônica (arranjo das regiões de elétrons): ${mol.geo_eletronica ? mol.geo_eletronica.nome.toLowerCase() : "não se aplica"}. Geometria molecular (posição dos átomos): ${mol.geo_molecular.nome.toLowerCase()}.`);
  } else if (mol.centros) mol.centros.filter(cc => cc.geo_molecular).forEach(cc => partes.push(`Em torno do ${mol.atomos[cc.atomo].el} (${cc.axe}): forma ${cc.geo_molecular.nome.toLowerCase()}.`));
  (mol.angulos || []).forEach(a => partes.push(`Ângulo ${a.rotulo}: ideal ${num(a.ideal, 1)}°${a.experimental != null ? `, medido ${num(a.experimental, 1)}°` : ""}.`));
  if (mol.polaridade) partes.push(mol.polaridade.polar === null ? "É um íon: a classificação polar/apolar de molécula neutra não se aplica."
    : mol.polaridade.polar ? `Molécula polar${mol.polaridade.dipolo_D != null ? `, momento de dipolo ${num(mol.polaridade.dipolo_D, 2)} D` : ""}.` : "Molécula apolar: os dipolos das ligações se cancelam.");
  return partes.join(" ");
}

/* ---------- visor ---------- */
export class Visor {
  constructor(el, { controles = true, autoGirar = false, distancia = 8 } = {}){
    this.el = el;
    this.opcoes = { ...OPCOES_PADRAO };
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = "visor-canvas";
    this.renderer.domElement.setAttribute("tabindex", "0");
    this.renderer.domElement.setAttribute("role", "img");
    el.appendChild(this.renderer.domElement);
    this.cena = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
    this.camera.position.set(0.6, 1.2, distancia);
    this.cena.add(new THREE.HemisphereLight(0xeaf2ff, 0x202a44, 1.25));
    const luz = new THREE.DirectionalLight(0xffffff, 1.6); luz.position.set(4, 6, 8); this.cena.add(luz);
    const luz2 = new THREE.DirectionalLight(0x9fc4ff, 0.6); luz2.position.set(-6, -2, -4); this.cena.add(luz2);
    this.pivo = new THREE.Group(); this.cena.add(this.pivo);
    this.controles = null;
    if (controles) {
      this.controles = new OrbitControls(this.camera, this.renderer.domElement);
      this.controles.enableDamping = !semMovimento();
      this.controles.minDistance = 2.5; this.controles.maxDistance = 30;
      this.controles.autoRotate = autoGirar && !semMovimento();
      this.controles.autoRotateSpeed = 1.2;
    }
    this.distancia = distancia;
    this._teclas = e => this.teclado(e);
    this.renderer.domElement.addEventListener("keydown", this._teclas);
    this._ro = new ResizeObserver(() => this.redimensionar()); this._ro.observe(el);
    this._clique();
    this.redimensionar();
    this.renderer.setAnimationLoop(() => this.quadro());
  }
  redimensionar(){
    const w = this.el.clientWidth || 300, h = this.el.clientHeight || 300;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  quadro(){
    if (this.anim) this.anim.passo();
    if (this.controles) this.controles.update();
    this.renderer.render(this.cena, this.camera);
  }
  mostrar(mol, opcoes){
    this.pararAnimacao(true);
    if (opcoes) Object.assign(this.opcoes, opcoes);
    this.mol = mol;
    this.reconstruir();
    this.renderer.domElement.setAttribute("aria-label", "Modelo 3D. " + descricao(mol) + " Use as setas para girar e + ou − para aproximar.");
  }
  definir(opcoes){ Object.assign(this.opcoes, opcoes); this.reconstruir(); }
  reconstruir(){
    this.pivo.clear();
    if (!this.mol) return;
    this.grupo = construirGrupo(this.mol, this.opcoes);
    this.pivo.add(this.grupo);
    if (this._sel !== undefined) this.destacar(this._sel);
  }
  enquadrar(){
    const caixa = new THREE.Box3().setFromObject(this.pivo), r = Math.max(1.6, caixa.getSize(new THREE.Vector3()).length() / 2);
    const d = r / Math.tan(this.camera.fov * Math.PI / 360) * 0.78;
    this.camera.position.set(0.15 * d, 0.2 * d, d);
    if (this.controles) { this.controles.target.set(0, 0, 0); this.controles.update(); }
    this.camera.lookAt(0, 0, 0);
  }
  teclado(e){
    const k = e.key, passo = 0.15;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "-", "=", "r", "R"].includes(k)) e.preventDefault(); else return;
    if (k === "ArrowLeft") this.pivo.rotation.y -= passo;
    if (k === "ArrowRight") this.pivo.rotation.y += passo;
    if (k === "ArrowUp") this.pivo.rotation.x -= passo;
    if (k === "ArrowDown") this.pivo.rotation.x += passo;
    if (k === "+" || k === "=") this.camera.position.multiplyScalar(0.9);
    if (k === "-") this.camera.position.multiplyScalar(1.1);
    if (k === "r" || k === "R") { this.pivo.rotation.set(0, 0, 0); this.enquadrar(); }
  }
  girar(dx, dy){ this.pivo.rotation.y += dx; this.pivo.rotation.x += dy; }
  zoom(f){ this.camera.position.multiplyScalar(f); }
  _clique(){
    const ray = new THREE.Raycaster(), p = new THREE.Vector2();
    let ini = null;
    this.renderer.domElement.addEventListener("pointerdown", e => { ini = [e.clientX, e.clientY]; });
    this.renderer.domElement.addEventListener("pointerup", e => {
      if (!ini || !this.aoClicarAtomo) return;
      if (Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 6) return;
      const r = this.renderer.domElement.getBoundingClientRect();
      p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(p, this.camera);
      const hit = ray.intersectObjects(this.pivo.children, true).find(h => h.object.userData.atomo !== undefined);
      this.aoClicarAtomo(hit ? hit.object.userData.atomo : null);
    });
  }
  destacar(i){
    this._sel = i;
    if (!this.grupo) return;
    this.grupo.traverse(o => {
      if (o.userData.atomo === undefined) return;
      if (!o.userData.matOriginal) o.userData.matOriginal = o.material;
      if (o.userData.atomo === i) { o.material = o.userData.matOriginal.clone(); o.material.emissive = new THREE.Color(0x3fa9ff); o.material.emissiveIntensity = 0.8; }
      else o.material = o.userData.matOriginal;
    });
  }

  /* Animação da repulsão: as regiões de elétrons começam em posições aleatórias e se afastam
     até o arranjo de menor repulsão. Os pares isolados (E) repelem mais. */
  animarRepulsao({ velocidade = 1, aoLegenda = () => {}, aoFim = () => {}, semente } = {}){
    if (!this.mol) return;
    const c = indicesCentros(this.mol)[0];
    if (c === undefined) return;
    this.pararAnimacao(true);
    const C = this.mol.atomos[c].pos;
    const viz = vizinhos(this.mol, c);
    const pares = (this.mol.pares_isolados || []).filter(p => p.atomo === c);
    const tipos = [...viz.map(() => "L"), ...pares.map(() => "E")];
    const sim = simuladorRepulsao(tipos, semente || sementeVSEPR(tipos));   // partida ao acaso que termina no arranjo do VSEPR
    const L = viz.length ? viz.reduce((s, k) => s + v.len(v.sub(this.mol.atomos[k].pos, C)), 0) / viz.length : 1.4;
    const g = new THREE.Group();
    const centro = new THREE.Mesh(new THREE.SphereGeometry(raioVisual(this.mol.atomos[c].el, "bolas"), 32, 20), mat(corElemento(this.mol.atomos[c].el)));
    g.add(centro);
    const itens = tipos.map((t, i) => {
      if (t === "L") {
        const el = this.mol.atomos[viz[i]].el;
        const bola = new THREE.Mesh(new THREE.SphereGeometry(raioVisual(el, "bolas"), 28, 18), mat(corElemento(el)));
        const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 12), mat(0xcfd6e6));
        g.add(bola, haste);
        return { t, bola, haste };
      }
      const lob = new THREE.Group(); g.add(lob);
      return { t, lob, eletrons: pares[i - viz.length].eletrons };
    });
    this.pivo.clear(); this.pivo.add(g);
    let parado = 0, quadros = 0;
    const self = this;
    const atualizar = () => {
      sim.posicoes.forEach((p, i) => {
        const it = itens[i];
        if (it.t === "L") {
          it.bola.position.copy(V3(v.mul(p, L)));
          it.haste.position.copy(V3(v.mul(p, L / 2))); it.haste.scale.set(1, L, 1);
          it.haste.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V3(p));
        } else { it.lob.clear(); it.lob.add(lobo(v.mul(p, 0.2), p, it.eletrons)); }
      });
    };
    atualizar();
    aoLegenda(`Início: ${viz.length} átomo(s) ligado(s) e ${pares.length} par(es) isolado(s) em posições aleatórias. Energia de repulsão: ${num(sim.energia(), 2)}.`);
    this.anim = {
      passo(){
        const n = Math.max(1, Math.round(3 * velocidade));
        let mov = 0;
        for (let k = 0; k < n; k++) mov += sim.passo(0.03);
        quadros++;
        atualizar();
        if (quadros % 15 === 0) aoLegenda(`Os pares se afastam… energia de repulsão ${num(sim.energia(), 2)} (quanto menor, mais estável). Par isolado–par isolado > par isolado–ligante > ligante–ligante.`);
        parado = mov / n < 2e-5 ? parado + 1 : 0;
        if (parado > 20 || quadros > 2500) {
          self.anim = null;
          aoLegenda(`Arranjo final de menor repulsão: ${self.mol.geo_eletronica ? self.mol.geo_eletronica.nome.toLowerCase() : "linear"} (geometria eletrônica). Olhando só os átomos: ${self.mol.geo_molecular ? self.mol.geo_molecular.nome.toLowerCase() : "—"}.`);
          aoFim();
        }
      },
      parar(){ self.anim = null; }
    };
    if (semMovimento()) { for (let k = 0; k < 3000 && this.anim; k++) this.anim.passo(); }
  }
  pararAnimacao(semRestaurar){
    if (this.anim) { this.anim = null; }
    if (!semRestaurar) this.reconstruir();
  }

  /* ---------- exportação ---------- */
  grupoExportavel(escala = 1){
    const g = construirGrupo(this.mol, { ...this.opcoes, rotulos: false, angulos: false, poliedro: "nenhum", dipolo: false });
    g.traverse(o => { if (o.isMesh && o.material && o.material.transparent) { o.material = o.material.clone(); o.material.opacity = Math.max(o.material.opacity, 0.6); } });
    g.scale.setScalar(escala);
    g.updateMatrixWorld(true);
    return g;
  }
  async exportarGLB(){
    const { GLTFExporter } = await import("../vendor/three/addons/exporters/GLTFExporter.js");
    const buf = await new GLTFExporter().parseAsync(this.grupoExportavel(), { binary: true });
    return new Blob([buf], { type: "model/gltf-binary" });
  }
  async exportarUSDZ(escala = 0.06){
    const { USDZExporter } = await import("../vendor/three/addons/exporters/USDZExporter.js");
    const cena = new THREE.Scene(); cena.add(this.grupoExportavel(escala));
    const arr = await new USDZExporter().parseAsync(cena, { quickLookCompatible: true });
    return new Blob([arr], { type: "model/vnd.usdz+zip" });
  }
  /* STL binário (impressão 3D): escala em mm por Å. */
  exportarSTL(mmPorA = 10){
    const g = this.grupoExportavel(mmPorA);
    const tris = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    g.traverse(o => {
      if (!o.isMesh || o.userData.par) return;
      const geo = o.geometry, pos = geo.attributes.position, idx = geo.index;
      const n = idx ? idx.count : pos.count;
      for (let i = 0; i < n; i += 3) {
        const i0 = idx ? idx.getX(i) : i, i1 = idx ? idx.getX(i + 1) : i + 1, i2 = idx ? idx.getX(i + 2) : i + 2;
        a.fromBufferAttribute(pos, i0).applyMatrix4(o.matrixWorld);
        b.fromBufferAttribute(pos, i1).applyMatrix4(o.matrixWorld);
        c.fromBufferAttribute(pos, i2).applyMatrix4(o.matrixWorld);
        tris.push([a.clone(), b.clone(), c.clone()]);
      }
    });
    const buf = new ArrayBuffer(84 + 50 * tris.length), dv = new DataView(buf);
    const cab = "Missao Geometria Molecular - " + (this.mol.formula || "");
    for (let i = 0; i < 80; i++) dv.setUint8(i, i < cab.length ? cab.charCodeAt(i) & 127 : 32);
    dv.setUint32(80, tris.length, true);
    let off = 84;
    const nrm = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    for (const [p, q, r] of tris) {
      nrm.crossVectors(e1.subVectors(q, p), e2.subVectors(r, p)).normalize();
      [nrm, p, q, r].forEach(V => { dv.setFloat32(off, V.x, true); dv.setFloat32(off + 4, V.y, true); dv.setFloat32(off + 8, V.z, true); off += 12; });
      dv.setUint16(off, 0, true); off += 2;
    }
    return new Blob([buf], { type: "model/stl" });
  }
  imagemPNG(){ this.renderer.render(this.cena, this.camera); return this.renderer.domElement.toDataURL("image/png"); }
  destruir(){
    this.renderer.setAnimationLoop(null);
    this._ro.disconnect();
    if (this.controles) this.controles.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss && this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
