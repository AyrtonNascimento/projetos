/* =========================================================
   LABQUIM e Estúdio 3D · equipamentos de proteção individual: luvas, máscara cirúrgica, óculos e jaleco.
   Luvas e jaleco são uma superfície contínua: uma função de distância (dedos, palma, mangas, dobras do
   material) vira malha em superficie(). Máscara e óculos são superfícies calculadas ponto a ponto.
   Tudo em METROS, frente em +z. A malha é calculada uma vez por página e reaproveitada.
   ========================================================= */
import * as THREE from "three";
import { M, mat, fis, std, mesh, grupo, cil, caixa, tubo, fio, tela2d, textura, sorteio, vidroMat } from "./base3d.js?v=20261217d";

const PI = Math.PI, V3 = THREE.Vector3;
const { sin, cos, abs, min, max, exp, sqrt } = Math;
const hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c);   // bem mais rápido que Math.hypot
const lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sino = (x, s) => exp(-(x * x) / (s * s));
/* valor numa tabela [[x, y], ...], com curva suave pelos pontos */
export function tab(t, x){
  const n = t.length - 1; if (x <= t[0][0]) return t[0][1]; if (x >= t[n][0]) return t[n][1];
  let i = 1; while (x > t[i][0]) i++;
  const inc = k => k <= 0 || k >= n ? 0 : (t[k + 1][1] - t[k - 1][1]) / (t[k + 1][0] - t[k - 1][0]), [x0, y0] = t[i - 1], [x1, y1] = t[i], h = x1 - x0, u = (x - x0) / h, d = (y1 - y0) / h;
  const a = i === 1 ? 1.5 * d - inc(1) / 2 : inc(i - 1), b = i === n ? 1.5 * d - inc(n - 1) / 2 : inc(i), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * a + (3 * u2 - 2 * u3) * y1 + (u3 - u2) * h * b;
}
const guardadas = new Map();
const uma = (k, fazer) => { if (!guardadas.has(k)) guardadas.set(k, fazer()); return guardadas.get(k); };

/* ---------- função de distância → malha (surface nets) ---------- */
const une = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const corta = (a, b, k) => -une(-a, -b, k);
function cone(x, y, z, a, b, ra, rb){
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = lim((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  return hypot(px - bx * h, py - by * h, pz - bz * h) - mix(ra, rb, h);
}
const elipsoide = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = sqrt(a * a + b * b + d * d); return (k - 1) * min(r[0], r[1], r[2]); };
const FINO = matchMedia("(pointer: coarse)").matches ? 1.3 : 1;   // no celular a malha é um pouco mais leve
/* f(x, y, z) < 0 por dentro. fora(x, y, z): tira os triângulos das aberturas (punho, gola).
   A malha fica aberta onde encosta na borda da caixa. */
function superficie(f, a, b, passo, fora = null, escUv = 20){
  passo *= FINO;
  const n = [0, 1, 2].map(i => Math.ceil((b[i] - a[i]) / passo) + 1), [nx, ny, nz] = n, nxy = nx * ny;
  const v = new Float32Array(nxy * nz), L = 6, raio = passo * L * 0.87 + passo;
  // blocos longe da superfície recebem um valor só: quase todo o volume é pulado
  for (let k0 = 0; k0 < nz; k0 += L) for (let j0 = 0; j0 < ny; j0 += L) for (let i0 = 0; i0 < nx; i0 += L) {
    const c = f(a[0] + (i0 + L / 2) * passo, a[1] + (j0 + L / 2) * passo, a[2] + (k0 + L / 2) * passo), longe = abs(c) > raio * 1.25;
    for (let k = k0; k < min(nz, k0 + L); k++) for (let j = j0; j < min(ny, j0 + L); j++) for (let i = i0; i < min(nx, i0 + L); i++)
      v[i + j * nx + k * nxy] = longe ? c : f(a[0] + i * passo, a[1] + j * passo, a[2] + k * passo);
  }
  const ind = new Int32Array(nxy * nz).fill(-1), pos = [], nor = [], uv = [], tri = [], e = passo * 0.35;
  const grad = (x, y, z) => { const p = f(x + e, y - e, z - e), q = f(x - e, y - e, z + e), r = f(x - e, y + e, z - e), s = f(x + e, y + e, z + e), gx = p - q - r + s, gy = s + r - p - q, gz = q + s - p - r, m = hypot(gx, gy, gz) || 1; return [gx / m, gy / m, gz / m, m / (4 * e)]; };
  const cant = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1], ar = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * nx + k * nxy; let s = 0; for (let q = 0; q < 8; q++) if (v[o + cant[q]] < 0) s++;
    if (!s || s === 8) continue;
    let x = 0, y = 0, z = 0, t = 0;
    for (const [p, q] of ar) { const A = v[o + cant[p]], B = v[o + cant[q]]; if ((A < 0) === (B < 0)) continue; const h = A / (A - B);
      x += mix(p & 1, q & 1, h); y += mix(p >> 1 & 1, q >> 1 & 1, h); z += mix(p >> 2, q >> 2, h); t++; }
    x = a[0] + (i + x / t) * passo; y = a[1] + (j + y / t) * passo; z = a[2] + (k + z / t) * passo;
    const g = grad(x, y, z), d = lim(f(x, y, z) / max(g[3], 0.3), -passo * 0.5, passo * 0.5); x -= g[0] * d; y = max(a[1], y - g[1] * d); z -= g[2] * d;
    ind[o] = pos.length / 3; pos.push(x, y, z); nor.push(g[0], g[1], g[2]); uv.push((x + z * 0.6) * escUv, (y + z * 0.3) * escUv);
  }
  const por = (p, q, r) => {
    if (p < 0 || q < 0 || r < 0) return;
    if (fora) { const m = i => (pos[p * 3 + i] + pos[q * 3 + i] + pos[r * 3 + i]) / 3; if (fora(m(0), m(1), m(2))) return; }
    tri.push(p, q, r);
  };
  const face = (p, q, r, s, vira) => { if (vira) { por(p, q, r); por(p, r, s); } else { por(p, r, q); por(p, s, r); } };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * nx + k * nxy, c = v[o] < 0;
    if (j && k && c !== v[o + 1] < 0) face(ind[o - nx - nxy], ind[o - nxy], ind[o], ind[o - nx], c);
    if (i && k && c !== v[o + nx] < 0) face(ind[o - 1 - nxy], ind[o - 1], ind[o], ind[o - nxy], c);
    if (i && j && c !== v[o + nxy] < 0) face(ind[o - 1 - nx], ind[o - nx], ind[o], ind[o - 1], c);
  }
  return geo(pos, nor, uv, tri);
}
function geo(pos, nor, uv, tri){
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(tri);
  if (nor) g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
  return g;
}
/* grade nu × nv de pontos p(i, j) → [x, y, z] (uv de 0 a 1) */
export function grade(nu, nv, p, fecha = false){
  const pos = [], uv = [], tri = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...p(i / nu, j / nv)); uv.push(i / nu, 1 - j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; tri.push(a, c, b, b, c, d); }
  const g = geo(pos, null, uv, tri);
  if (fecha) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), m = hypot(x, y, z) || 1; n.setXYZ(a, x / m, y / m, z / m); n.setXYZ(b, x / m, y / m, z / m); } }
  return g;
}
function espelhar(g){
  const e = g.clone(), p = e.attributes.position, n = e.attributes.normal, i = e.index.array;
  for (let k = 0; k < p.count; k++) { p.setX(k, -p.getX(k)); n.setX(k, -n.getX(k)); }
  for (let k = 0; k < i.length; k += 3) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; }
  return e;
}
const tuboCurvo = (pts, r, m, seg = 160, fecha = false, lados = 10) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), fecha), seg, r, lados, fecha), m);
/* relevo em tons de cinza repetido (grão da borracha, trama do tecido) */
function relevo(desenhar, n = 256, repete = true){
  const c = tela2d(n, n), g = c.getContext("2d"); desenhar(g, n); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* =============== luvas descartáveis de nitrila (par) =============== */
const DEDOS = [   // base, comprimento, inclinação (rad), raio na base e na ponta, curvatura para a frente
  { b: [0.0310, 0.149, 0], L: 0.069, a: 0.165, r: [0.0114, 0.0094], c: 0.16 }, { b: [0.0100, 0.156, 0], L: 0.077, a: 0.035, r: [0.0116, 0.0095], c: 0.13 },
  { b: [-0.0112, 0.152, 0], L: 0.071, a: -0.115, r: [0.0112, 0.0092], c: 0.17 }, { b: [-0.0315, 0.141, 0], L: 0.056, a: -0.30, r: [0.0102, 0.0083], c: 0.22 }
].map(d => {
  const ps = [d.b]; let g = d.c * 0.5;
  for (const t of [0.44, 0.30, 0.26]) { const p = ps[ps.length - 1], l = d.L * t; ps.push([p[0] + sin(d.a) * l * cos(g), p[1] + cos(d.a) * l * cos(g), p[2] + sin(g) * l]); g += d.c; }
  return { ...d, ps };
});
const POLEGAR = [[0.020, 0.080, 0.005], [0.0425, 0.111, 0.013], [0.0585, 0.139, 0.016], [0.0665, 0.163, 0.013]], R_POL = [0.0165, 0.0138, 0.0122, 0.0101];
function luvaForma(x, y, z){
  // punho largo e mão; longe dos dedos (ou do punho) eles nem entram na conta
  if (y > 0.185) return luvaDedos(x, y, z);
  const rx = tab([[0, 0.0475], [0.03, 0.0435], [0.066, 0.0335], [0.1, 0.037]], y), rz = tab([[0, 0.030], [0.03, 0.0265], [0.066, 0.0205], [0.1, 0.0165]], y);
  let d = corta((sqrt((x / rx) * (x / rx) + (z / rz) * (z / rz)) - 1) * rz, y - 0.094, 0.02);
  for (const f of DEDOS) d = une(d, cone(x, y, z, [f.b[0] * 0.62, 0.082, 0.001], f.b, 0.0160, f.r[0] + 0.0012), 0.016);
  d = une(d, elipsoide(x, y, z, [-0.024, 0.104, 0.005], [0.0145, 0.034, 0.0135]), 0.012);
  let p = 1; for (let i = 0; i < 3; i++) p = une(p, cone(x, y, z, POLEGAR[i], POLEGAR[i + 1], R_POL[i], R_POL[i + 1]), 0.0025);
  d = une(d, p, 0.017);
  return y < 0.118 ? d : une(d, luvaDedos(x, y, z), 0.0065);
}
function luvaDedos(x, y, z){
  let t = 1;
  for (const f of DEDOS) {
    const R = [f.r[0], mix(f.r[0], f.r[1], 0.36), mix(f.r[0], f.r[1], 0.68), f.r[1]]; let q = 1;
    for (let i = 0; i < 3; i++) q = une(q, cone(x, y, z, f.ps[i], f.ps[i + 1], R[i], R[i + 1]), 0.0012);
    t = min(t, q);
  }
  return t;
}
/* dobras: a borracha enruga nas juntas, repuxa do polegar para a palma e sobra no punho */
const JUNTAS = [...DEDOS.flatMap(f => [[f.ps[0], f.ps[1], 1, 0.00020], [f.ps[1], f.ps[2], 1, 0.00015]]), [POLEGAR[1], POLEGAR[2], 0.9, 0.00022]].map(([a, b, t, A]) => {
  const v = new V3(...b).sub(new V3(...a)), u = v.clone().normalize(); return { c: new V3(...a).addScaledVector(v, t).toArray(), u: u.toArray(), A };
});
function luvaDobras(x, y, z){
  let w = 0; const o = sin(x * 110 + y * 60) * 0.7 + sin(y * 85 - x * 65 + z * 90) * 0.8;
  for (const j of JUNTAS) {
    const dx = x - j.c[0], dy = y - j.c[1], dz = z - j.c[2], q = dx * dx + dy * dy + dz * dz; if (q > 0.0004) continue;
    const t = dx * j.u[0] + dy * j.u[1] + dz * j.u[2]; w += j.A * cos(t * 900 + o * 0.9) * sino(t, 0.0065) * (0.55 + 0.45 * sin(x * 700 + z * 500));
  }
  const crista = (u, p) => { const s = 0.5 + 0.5 * sin(u); return s ** p; };
  const palma = suave(0.07, 0.092, y) * (1 - suave(0.138, 0.154, y)), polegar = sino(hypot(x - 0.034, y - 0.112), 0.034);
  const frenteP = 0.35 + 0.65 * suave(-0.006, 0.008, z);
  w += frenteP * palma * 0.0008 * crista((x * 0.80 + y * 0.60) * 330 + o * 0.8, 3) * (0.15 + 0.95 * polegar);          // repuxo do polegar
  w += frenteP * palma * 0.0005 * crista((y * 0.94 - x * 0.34) * 260 + o * 0.9 + 1, 4) * suave(0.02, -0.02, x);           // lado do mindinho
  const a = Math.atan2(z, x), punho = 1 - suave(0.045, 0.088, y);
  w += punho * (0.0012 * sin(a * 5 + y * 38 + 0.8) + 0.0007 * sin(a * 9 - y * 75 + 2.1) + 0.0004 * sin(a * 15 + y * 130)) * (0.45 + 0.55 * suave(0, 0.02, y));
  w += 0.0012 * crista(y * 300 + x * 60 * sin(a) + o * 0.8, 3) * sino(y - 0.066, 0.016);                       // pulso
  return w;
}
const luvaSdf = (x, y, z) => { const d = luvaForma(x, y, z); return abs(d) > 0.006 ? d : d - luvaDobras(x, y, z); };
export function luvas(){
  const m = mat("nitrila", () => fis({ color: 0x3d7fd6, roughness: 0.46, clearcoat: 0.22, clearcoatRoughness: 0.42, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color(0x9cc8ff), side: THREE.DoubleSide, bumpScale: 0.35,
    bumpMap: relevo((g, n) => { const r = sorteio(3); g.fillStyle = "#808080"; g.fillRect(0, 0, n, n); for (let i = 0; i < 5200; i++) { const c = r() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${c},${c},${c},.10)`; g.beginPath(); g.arc(r() * n, r() * n, 0.6 + r() * 1.7, 0, 7); g.fill(); } }) }));
  const [esq, dir, barra, barraE] = uma("luvas", () => {
    const g = superficie(luvaSdf, [-0.062, 0, -0.04], [0.085, 0.25, 0.062], 0.0017, null, 28);
    // bainha enrolada do punho
    const aro = []; for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * PI, cx = cos(a), cz = sin(a); let r0 = 0.01, r1 = 0.08; for (let k = 0; k < 18; k++) { const r = (r0 + r1) / 2; luvaSdf(cx * r, 0.0016, cz * r) < 0 ? r0 = r : r1 = r; } aro.push(new V3(cx * r0, 0.0015, cz * r0)); }
    const b = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(aro, true), 144, 0.0015, 8, true);
    return [g, espelhar(g), b, espelhar(b)];
  });
  const A = grupo(mesh(esq, m), mesh(barra, m)), B = grupo(mesh(dir, m), mesh(barraE, m)); A.position.set(-0.084, 0, 0); A.rotation.y = 0.16; B.position.set(0.084, 0, 0.004); B.rotation.y = -0.16;
  return grupo(A, B);
}

/* =============== máscara cirúrgica de três camadas =============== */
const PREGAS = [0.30, 0.50, 0.70];
/* u: -1 (lateral) a 1; v: 0 (nariz) a 1 (queixo); dentro: recuo da camada interna */
function mascaraPonto(u, v, dentro = 0){
  const s = abs(u), lado = s ** 1.9, ang = u * 1.27;
  const yc = tab([[0, 0.121], [0.14, 0.109], [0.5, 0.062], [0.8, 0.020], [1, 0]], v), yl = mix(0.1, 0.027, v);
  const W = mix(0.0765, 0.0715, v * v), D = tab([[0, 0.067], [0.22, 0.083], [0.5, 0.0845], [0.8, 0.074], [1, 0.050]], v);
  let y = mix(yc, yl, lado), x = W * sin(ang), z = D * cos(ang) - 0.012 * lado;
  z += 0.013 * sino(u, 0.17) * (1 - suave(0.02, 0.42, v)); y += 0.004 * sino(u, 0.2) * (1 - suave(0, 0.2, v));               // nariz
  x *= 1 + 0.05 * sin(v * PI) * (1 - lado);
  // pregas: cada degrau cobre o de baixo; presas nas laterais, abertas no meio
  let p = 0; for (let i = 0; i < 3; i++) { const a = PREGAS[i - 1] ?? 0.14, b = PREGAS[i]; if (v > a && v <= b + 0.0005) p = 0.0031 * ((v - a) / (b - a)) ** 1.5; }
  p *= 0.45 + 0.55 * suave(0.05, 0.9, s); p *= 1 - suave(0.955, 1, s) * 0.7;
  const borda = sin(v * PI) ** 0.5;
  const ruga = borda * (1 - lado * 0.4) * (0.0007 * sin(u * 6 + v * 8 + sin(v * 6 + u * 5) * 1.8) + 0.00025 * sin(u * 23 - v * 19 + sin(u * 7) * 2) + 0.0010 * sino(s - 0.74, 0.13) * sin(v * 34 + s * 22));
  const n = p + ruga - dentro, cx = sin(ang) / W, cz = cos(ang) / D, k = hypot(cx, cz);
  return [x + cx / k * n, y - 0.25 * n, z + cz / k * n];
}
export function mascara(){
  const pontos = (g, n, inv) => {   // soldas por ultrassom, em relevo
    const r = sorteio(9); g.fillStyle = "#8c8c8c"; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 26000; i++) { const c = r() > 0.5 ? 255 : 0; g.strokeStyle = `rgba(${c},${c},${c},.09)`; g.lineWidth = 1; const x = r() * n, y = r() * n, a = r() * 7, l = 4 + r() * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * l, y + sin(a) * l); g.stroke(); }
    const ponto = (x, y, w, h) => { g.fillStyle = "rgba(0,0,0,.62)"; g.beginPath(); g.roundRect(x * n - w / 2, y * n - h / 2, w, h, 3); g.fill(); g.strokeStyle = "rgba(255,255,255,.3)"; g.stroke(); };
    for (let x = 0.015; x < 0.99; x += 0.0105) { ponto(x, 0.022, 13, 7); ponto(x, 0.098, 13, 7); ponto(x, 0.975, 13, 7); }
    for (let y = 0.15; y < 0.95; y += 0.028) for (const c of [0.012, 0.024, 0.036]) { ponto(c, y, 9, 15); ponto(1 - c, y, 9, 15); }
    g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.roundRect(0.27 * n, 0.045 * n, 0.46 * n, 0.03 * n, 12); g.fill();   // clipe nasal
  };
  const tnt = (k, cor) => mat(k, () => std({ color: cor, roughness: 0.92, side: THREE.DoubleSide, bumpScale: 1.6, bumpMap: uma("mascaraRelevo", () => relevo(pontos, 2048, false)) }));
  const azul = tnt("tntAzul", 0x9fcbe6), branco = tnt("tntBranco", 0xf7f8f8), el = mat("elastico", () => std({ color: 0xf4f4f2, roughness: 0.85 }));
  const [fora, dentro] = uma("mascara", () => {
    // linhas extras nas pregas deixam o degrau nítido
    const vs = [...new Set([...Array(61).keys()].map(i => i / 60).concat(PREGAS.flatMap(p => [p - 0.0035, p, p + 0.0006, p + 0.0025])))].sort((a, b) => a - b), n = vs.length - 1;
    const f = d => { const g = grade(120, n, (i, j) => mascaraPonto(i * 2 - 1, vs[Math.round(j * n)], d)), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - vs[Math.floor(k / 121)]); return g; };
    return [f(0), f(0.0009)];
  });
  const g = grupo(mesh(fora, azul), mesh(dentro, branco));
  for (const v of [0, 1]) g.add(tuboCurvo([...Array(41).keys()].map(i => mascaraPonto(i / 20 - 1, v, 0.0004)), 0.0007, azul, 120, false, 8));   // borda dobrada
  for (const s of [-1, 1]) {
    g.add(tuboCurvo([...Array(15).keys()].map(i => mascaraPonto(s, i / 14, 0.0004)), 0.0011, branco, 60, false, 8));
    const a = mascaraPonto(s * 0.975, 0.03, 0.0016), b = mascaraPonto(s * 0.975, 0.965, 0.0016);
    g.add(tuboCurvo([a, [a[0] + s * 0.003, a[1] + 0.005, a[2] - 0.022], [s * 0.0835, 0.108, -0.045], [s * 0.084, 0.101, -0.071], [s * 0.0825, 0.072, -0.080], [s * 0.080, 0.044, -0.066], [s * 0.077, 0.029, -0.036], [b[0] + s * 0.002, b[1] - 0.002, b[2] - 0.016], b], 0.00135, el, 120));
    for (const p of [a, b]) { const q = mesh(new THREE.SphereGeometry(0.0026, 16, 10), el); q.scale.set(0.5, 1, 1.2); q.position.set(...p); g.add(q); }
  }
  return g;
}

/* =============== óculos de segurança (policarbonato, proteção lateral, hastes reguláveis) =============== */
export function oculos(){
  const preto = mat("armacao", () => fis({ color: 0x15161a, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.18, side: THREE.DoubleSide }));
  const lente = mat("policarb", () => vidroMat({ cor: 0xeef8ff, opacidade: 0.13, borda: 0.72, forca: 2 })), aresta = mat("policarbA", () => fis({ color: 0xc3d8e2, transparent: true, opacity: 0.62, roughness: 0.06, clearcoat: 1 }));
  const g = grupo();
  // vista de cima: frente levemente curva que dobra para as laterais
  const cam = new THREE.CatmullRomCurve3([[-0.0715, -0.046], [-0.0722, -0.026], [-0.0716, -0.004], [-0.0685, 0.0065], [-0.060, 0.0135], [-0.040, 0.0195], [-0.020, 0.0225], [0, 0.0233], [0.020, 0.0225], [0.040, 0.0195], [0.060, 0.0135], [0.0685, 0.0065], [0.0716, -0.004], [0.0722, -0.026], [0.0715, -0.046]].map(([x, z]) => new V3(x, 0, z)), false, "centripetal");
  const topo = 0.047, N = 220, P = [...Array(N + 1).keys()].map(i => cam.getPointAt(i / N));
  const base = p => { const x = abs(p.x), lat = suave(0.010, -0.046, p.z) * suave(0.060, 0.070, x), nariz = 0.0262 * sqrt(max(0, 1 - (x / 0.0178) ** 2.4)); return max(nariz, mix(0.0010 + 0.0025 * sino(x - 0.017, 0.016) + 0.0070 * suave(0.030, 0.074, x) ** 1.4, 0.018, lat)); };
  g.add(mesh(grade(N, 8, (i, j) => { const p = P[Math.round(i * N)]; return [p.x, mix(topo, base(p), j), p.z]; }), lente));
  g.add(tuboCurvo(P.filter((p, i) => i % 2 === 0 || abs(p.x) < 0.022).map(p => [p.x, base(p), p.z]), 0.00065, aresta, 400));
  for (const s of [0, N]) g.add(tubo([P[s].x, base(P[s]), P[s].z], [P[s].x, topo, P[s].z], 0.0007, aresta));
  // divisão entre a lente e a proteção lateral, com as aberturas de ventilação
  for (const s of [-1, 1]) {
    g.add(tubo([s * 0.0712, 0.0072, -0.001], [s * 0.0712, topo, -0.001], 0.0007, aresta));
    for (let i = 0; i < 5; i++) g.add(tubo([s * 0.0725, 0.0155 + i * 0.0042, -0.0085], [s * 0.0725, 0.0155 + i * 0.0042, -0.0155], 0.00075, aresta, 8));
  }
  // apoio do nariz: arco transparente com profundidade
  const arco = [...Array(33).keys()].map(i => { const x = mix(-0.0182, 0.0182, i / 32); return [x, x * x > 0.00032 ? 0.0035 : max(0.0035, 0.0262 * (max(0, 1 - (abs(x) / 0.0182) ** 2.4)) ** 0.5), 0.0232 - 1.9 * x * x]; });
  g.add(mesh(grade(32, 6, (i, j) => { const p = arco[Math.round(i * 32)], a = sin(j * PI) * 0.0012; return [p[0] * (1 + j * 0.10), p[1] - a - j * 0.0016, p[2] - j * 0.0125]; }), lente));
  g.add(tuboCurvo(arco, 0.0016, aresta, 90), tuboCurvo(arco.map(p => [p[0] * 1.10, p[1] - 0.0016, p[2] - 0.0125]), 0.0012, aresta, 90));
  // armação: barra contínua sobre a lente, mais alta no meio
  const Q = P.filter(p => p.z > -0.0225), nq = Q.length - 1;
  g.add(mesh(grade(28, nq, (i, j) => {
    const k = Math.round(j * nq), p = Q[k], a = Q[max(0, k - 1)], b = Q[min(nq, k + 1)], tx = b.x - a.x, tz = b.z - a.z, l = hypot(tx, tz), nx = -tz / l, nz = tx / l, x = abs(p.x);
    const fim = suave(0, 0.02, min(j, 1 - j)), q = i * 2 * PI, ce = v => Math.sign(v) * abs(v) ** 0.62, alt = (0.0052 + 0.0017 * (1 - suave(0.024, 0.027, x))) * mix(0.9, 1, fim), esp = 0.0031 * mix(0.9, 1, fim);
    const cy = topo + 0.0012 - 0.0017 * (1 - suave(0.024, 0.027, x)), c = ce(cos(q)) * esp + 0.0004 + 0.0012 * (sin(q) > 0 ? -sin(q) : 0), y = ce(sin(q)) * alt;
    return [p.x + nx * c, cy + y, p.z + nz * c];
  }, true), preto));
  for (const s of [-1, 1]) {
    // charneira
    g.add(caixa(0.0066, 0.0118, 0.012, preto, s * 0.0728, topo - 0.0052, -0.0255, 0.0016));
    const pino = cil(0.0016, 0.0016, 0.0116, M.metal(), topo - 0.0056, 24, s * 0.0745, -0.0312); g.add(pino);
    // haste: capa com os dentes do ajuste de comprimento e ponta curva com o furo do cordão
    const h = new THREE.Group(); h.position.set(s * 0.0742, topo + 0.0005, -0.031); h.rotation.y = s * 0.035; g.add(h);
    h.add(caixa(0.0052, 0.0104, 0.047, preto, 0, -0.0052, -0.0235, 0.0016));
    for (let i = 0; i < 6; i++) h.add(caixa(0.0056, 0.0034, 0.0026, M.plastico(0x2c2e34), 0, -0.0017, -0.0135 - i * 0.0055, 0.0004));
    const f = new THREE.Shape(); f.moveTo(0.03, 0.0031); f.lineTo(0.066, 0.0033); f.bezierCurveTo(0.083, 0.0034, 0.094, -0.002, 0.1035, -0.0135); f.bezierCurveTo(0.1085, -0.0195, 0.1135, -0.0255, 0.1165, -0.031); f.bezierCurveTo(0.1195, -0.0385, 0.1085, -0.0435, 0.1035, -0.0365);
    f.bezierCurveTo(0.099, -0.0285, 0.0945, -0.021, 0.089, -0.0145); f.bezierCurveTo(0.083, -0.0075, 0.077, -0.0038, 0.066, -0.0036); f.lineTo(0.03, -0.0034); f.closePath();
    const furo = new THREE.Path(); furo.absarc(0.1108, -0.0352, 0.0019, 0, 2 * PI, true); f.holes.push(furo);
    const e = new THREE.ExtrudeGeometry(f, { depth: 0.0014, bevelEnabled: true, bevelThickness: 0.0009, bevelSize: 0.0009, bevelOffset: -0.0009, bevelSegments: 4, curveSegments: 28 }); e.translate(0, 0, -0.0007); e.rotateY(PI / 2);
    h.add(mesh(e, preto));
  }
  return g;
}

/* =============== jaleco de algodão, no cabide =============== */
const BRACO = [[0.184, 0.880, -0.004], [0.258, 0.640, 0.004], [0.292, 0.400, 0.034]];
const giroManga = (() => { const a = BRACO[1], b = BRACO[2], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return a.map((v, i) => (b[i] - v) / l); })();
function mangaForma(x, y, z){
  const s = abs(x);
  let b = une(cone(s, y, z, BRACO[0], BRACO[1], 0.064, 0.060), cone(s, y, z, BRACO[1], [BRACO[2][0] + giroManga[0] * 0.08, BRACO[2][1] + giroManga[1] * 0.08, BRACO[2][2] + giroManga[2] * 0.08], 0.060, 0.054), 0.03);
  // pregas da manga: cotovelo e punho
  if (abs(b) < 0.03) { const o = sin(z * 47 + x * 31) * 1.1 + sin(y * 29 - z * 38 + x * 9) * 1.2, k = x > 0 ? 1 : -0.7, dir = 0.5 + 0.5 * sin(z * 34 * k + y * 21 + 0.7);
    b -= 0.0046 * dir * sino(y - 0.640, 0.06) * sin(y * 88 + z * 62 * k + o) + 0.0026 * (1 - dir * 0.7) * sino(y - 0.475, 0.055) * sin(y * 104 - z * 58 * k + o) + 0.0024 * sin(s * 40 + z * 45 * k + y * 14 + o); }
  return b;
}
function jalecoForma(x, y, z){
  const s = abs(x), th = Math.atan2(z * 1.7, x);
  const solto = 1 - suave(0.05, 0.62, y), pano = solto * (0.010 * sin(th * 5 + 0.6) + 0.006 * sin(th * 9 + y * 3 + 2)) * (z > 0 ? suave(0, 0.10, s) : 1);
  const rx = tab([[0, 0.262], [0.5, 0.218], [0.75, 0.222], [1, 0.212]], y) + pano, rz = tab([[0, 0.142], [0.5, 0.112], [0.78, 0.118], [1, 0.094]], y) + pano * 0.8;
  let d = (sqrt((s / rx) ** 2.2 + (abs(z) / rz) ** 2.2) ** (2 / 2.2) - 1) * rz;
  d = corta(d, (y - (0.998 - 0.30 * s - 0.35 * max(0, z - 0.02) - 0.15 * max(0, -z - 0.03))) * 0.93, 0.07);
  const b = s < 0.06 ? 1 : max(mangaForma(x, y, z), manga(x, y, z));
  d = une(d, b, mix(0.004, 0.030, suave(0.62, 0.84, y)));
  if (abs(d) < 0.03) d -= 0.0022 * sin(x * 26 + y * 7 + sin(y * 9 + x * 5) * 1.4) * suave(0.03, 0.07, s) * (1 - suave(0.6, 0.8, y));
  if (abs(d) < 0.03 && y > 0.6) d -= 0.0020 * sino(s - 0.150, 0.045) * sino(y - 0.79, 0.06) * sin((s * 0.9 + y * 0.8) * 105 + z * 30);       // repuxo da cava
  return d;
}
const V_BAIXO = 0.735;
const manga = (x, y, z) => { const s = abs(x); return (s - BRACO[2][0]) * giroManga[0] + (y - BRACO[2][1]) * giroManga[1] + (z - BRACO[2][2]) * giroManga[2]; };
/* abertura do pescoço e decote em V */
function decote(x, y, z){ const n = hypot(x, (z - 0.004) * 1.1) - 0.081 - max(0, y - 0.95) * 0.3, v = max((abs(x) - (y - V_BAIXO) * 0.345) * 0.94, -z); return y < V_BAIXO - 0.02 ? 1 : max(min(y > 0.90 ? n : 1, v), 0.5 * (V_BAIXO - y)); }
const jalecoSdf = (x, y, z) => { const d = jalecoForma(x, y, z); return y > V_BAIXO - 0.02 ? max(d, -decote(x, y, z)) : d; };
/* altura da frente do tecido em (x, y) */
function frente(x, y){ let z = 0.2; for (let i = 0; i < 60; i++) { const d = jalecoForma(x, y, z); if (abs(d) < 0.00002) break; z -= d * 0.8; } return z; }
/* a trama do tecido na mesma escala em todas as peças */
function pano(g){ const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + p.getZ(i) * 0.6) * 30, (p.getY(i) + p.getZ(i) * 0.3) * 30); return g; }
/* peça de pano aplicada sobre a frente, entre duas linhas; as bordas descem até o tecido */
function aplicar(m, A, B, alto = 0.0022, nu = 18, nv = 30){
  if (A[0][0] < B[0][0]) [A, B] = [B, A];   // face para fora
  const em = (l, t) => { const k = t * (l.length - 1), i = min(l.length - 2, Math.floor(k)); return [mix(l[i][0], l[i + 1][0], k - i), mix(l[i][1], l[i + 1][1], k - i)]; };
  return mesh(pano(grade(nu, nv, (i, j) => { const a = em(A, j), b = em(B, j), x = mix(a[0], b[0], i), y = mix(a[1], b[1], i), q = i === 0 || i === 1 || j === 0 || j === 1; return [x, y, frente(x, y) + (q ? -0.001 : alto)]; })), m);
}
const costura = (pts, m, alto = 0.0026, r = 0.00055) => { const l = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 10; k++) { const x = mix(pts[i][0], pts[i + 1][0], k / 10), y = mix(pts[i][1], pts[i + 1][1], k / 10); l.push([x, y, frente(x, y) + alto]); } const u = pts[pts.length - 1]; l.push([u[0], u[1], frente(u[0], u[1]) + alto]); return tuboCurvo(l, r, m, l.length * 2, false, 6); };
export function jaleco(){
  const trama = () => relevo((g, n) => { g.fillStyle = "#808080"; g.fillRect(0, 0, n, n); for (let i = 0; i < n; i += 4) { g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(i, 0, 2, n); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(0, i, n, 2); } });
  const m = mat("algodao", () => std({ color: 0xf6f7f9, roughness: 0.93, side: THREE.DoubleSide, bumpScale: 0.5, bumpMap: trama() })), linha = mat("linhaJ", () => std({ color: 0xd3d7dd, roughness: 0.9 })), botao = mat("botaoJ", () => fis({ color: 0xf3f1ea, roughness: 0.2, clearcoat: 1 }));
  const base = uma("jaleco", () => {
    const g = new THREE.Group();
    g.add(mesh(superficie(jalecoSdf, [-0.40, 0, -0.20], [0.40, 1.02, 0.20], 0.0068, (x, y, z) => jalecoForma(x, y, z) < -0.0035 || (y < 0.46 && abs(x) > BRACO[2][0] - 0.075 && abs(manga(x, y, z)) < 0.0025 && mangaForma(x, y, z) < -0.0025), 30), m));
    // barras das mangas e da saia
    for (const s of [-1, 1]) {
      const c = new V3(...BRACO[2]).addScaledVector(new V3(...giroManga), -0.002), u = new V3(0, 0, 1).cross(new V3(...giroManga)).normalize(), w = new V3(...giroManga).cross(u);
      for (const [rec, r] of [[0, 0.0024], [0.022, 0.0006]]) { const aro = []; for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI, q = u.clone().multiplyScalar(cos(a)).addScaledVector(w, sin(a)), o = c.clone().addScaledVector(new V3(...giroManga), -rec); let r0 = 0.02, r1 = 0.09; for (let k = 0; k < 14; k++) { const t = (r0 + r1) / 2; mangaForma(s * (o.x + q.x * t), o.y + q.y * t, o.z + q.z * t) < 0 ? r0 = t : r1 = t; } const p = o.addScaledVector(q, r0); aro.push([s * p.x, p.y, p.z]); } g.add(tuboCurvo(aro, r, rec ? linha : m, 120, true, 8)); }
    }
    for (const [y, r] of [[0.002, 0.0019], [0.026, 0.0006]]) { const aro = []; for (let i = 0; i < 120; i++) { const a = i / 120 * 2 * PI; let r0 = 0.05, r1 = 0.4; for (let k = 0; k < 16; k++) { const t = (r0 + r1) / 2; jalecoForma(cos(a) * t, y, sin(a) * t) < 0 ? r0 = t : r1 = t; } aro.push([cos(a) * r0, y, sin(a) * r0]); } g.add(tuboCurvo(aro, r, r > 0.001 ? m : linha, 360, true, 8)); }
    // frente sobreposta (vista dos botões)
    g.add(aplicar(m, [[-0.019, 0.004], [-0.019, V_BAIXO]], [[0.019, 0.004], [0.019, V_BAIXO - 0.005]], 0.0026, 10, 90), costura([[-0.014, 0.01], [-0.014, 0.3], [-0.014, V_BAIXO - 0.01]], linha, 0.0029), costura([[0.014, 0.01], [0.014, 0.3], [0.014, V_BAIXO - 0.02]], linha, 0.0029));
    for (let i = 0; i < 5; i++) { const y = V_BAIXO - 0.022 - i * 0.122, z = frente(0, y), b = grupo(cil(0.0082, 0.0078, 0.0026, botao, 0, 36)); const aro = mesh(new THREE.TorusGeometry(0.0066, 0.0009, 8, 36), botao); aro.rotation.x = PI / 2; aro.position.y = 0.0026; b.add(aro);
      for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(cil(0.0008, 0.0008, 0.0004, M.plastico(0x9aa0a8), 0.0025, 10, a * 0.0018, c * 0.0018)); b.rotation.x = PI / 2; b.position.set(0, y, z + 0.0024); g.add(b); }
    // bolsos: dois embaixo e um no peito (lado esquerdo de quem veste)
    const bolso = (cx, y0, w, h) => { const e = cx - w / 2, d = cx + w / 2, c = 0.016; g.add(aplicar(m, [[e + c, y0], [e, y0 + c], [e, y0 + h * 0.5], [e, y0 + h]], [[d - c, y0], [d, y0 + c], [d, y0 + h * 0.5], [d, y0 + h]], 0.0034, 22, 30),
      costura([[e + 0.004, y0 + h - 0.001], [e + 0.004, y0 + c], [e + c + 0.001, y0 + 0.004], [d - c - 0.001, y0 + 0.004], [d - 0.004, y0 + c], [d - 0.004, y0 + h - 0.001]], linha, 0.0037), costura([[e + 0.003, y0 + h - 0.022], [d - 0.003, y0 + h - 0.022]], linha, 0.0037)); };
    bolso(-0.118, 0.285, 0.135, 0.165); bolso(0.118, 0.285, 0.135, 0.165); bolso(0.108, 0.625, 0.100, 0.118);
    // lapelas
    for (const s of [-1, 1]) { const v = y => (y - V_BAIXO) * 0.345, l = p => p.map(([x, y]) => [s * x, y]);
      g.add(aplicar(m, l([[-0.004, V_BAIXO - 0.014], [v(0.80) - 0.007, 0.80], [v(0.87) - 0.007, 0.87], [v(0.912) - 0.006, 0.912]]), l([[0.012, V_BAIXO - 0.006], [0.074, 0.815], [0.108, 0.868], [0.083, 0.893]]), 0.0052, 18, 34)); }
    // gola virada: sobe em volta do pescoço e cai por fora
    const gola = (i, j) => {
      const a = mix(-2.62, 2.62, j), f = abs(a) / 2.62, fr = suave(0.55, 1, f), sx = sin(a), cz = -cos(a);          // a = 0 nas costas
      const px = sx * 0.0745, pz = cz * 0.066 + 0.004, yb = mix(0.966, 0.905, fr), cai = mix(0.046, 0.030, fr);
      const tr = [[0, -0.006, 0.003], [0.25, 0.016, 0.000], [0.45, 0.026, 0.004], [0.62, 0.020, 0.012], [1, -cai + 0.012, 0.042 + 0.016 * fr]], k = tab(tr.map(t => [t[0], t[1]]), i), r = tab(tr.map(t => [t[0], t[2]]), i);
      let x = px + sx * r * 1.05, y = yb + k * mix(1, 0.75, fr), z = pz + cz * r * 0.8;
      for (let q = 0; q < 5; q++) { const d = jalecoForma(x, y, z) - 0.006; if (d < 0 && i > 0.5) { y -= d * 0.85; z -= d * 0.5 * (cz > 0 ? 1 : -1); } }
      return [x, y, z];
    };
    const beira = (p, n) => tuboCurvo([...Array(n + 1).keys()].map(k => p(k / n)), 0.0012, m, n * 2, false, 8);
    g.add(mesh(pano(grade(20, 90, gola)), m), beira(k => gola(1, k), 60), beira(k => gola(0.4 + 0.6 * k, 0), 14), beira(k => gola(0.4 + 0.6 * k, 1), 14));
    // cabide
    const pau = mat("cabide", () => fis({ color: 0xb98a55, roughness: 0.42, clearcoat: 0.4 })), aco = M.metal();
    g.add(tuboCurvo([[-0.185, 0.905, -0.004], [-0.10, 0.937, -0.004], [-0.03, 0.962, -0.004], [0, 0.967, -0.004], [0.03, 0.962, -0.004], [0.10, 0.937, -0.004], [0.185, 0.905, -0.004]], 0.0085, pau, 80, false, 16));
    g.add(tuboCurvo([[0, 0.965, -0.004], [0, 1.035, -0.004], [0.004, 1.052, -0.004], [0.022, 1.066, -0.004], [0.028, 1.088, -0.004], [0.014, 1.108, -0.004], [-0.010, 1.108, -0.004], [-0.024, 1.091, -0.004]], 0.0021, aco, 90, false, 12));
    return g;
  });
  return base.clone();
}
