/* =========================================================
   GEPTEC Estúdio 3D · a cena (JSON) vira um modelo 3D (THREE.Group, em metros, base em y = 0).
   Usado pelo estúdio, pelo visor público (3d/index.html) e pelo LABQUIM (modelo "estudio:N").
   Cena: { v: 1, objetos: [...], fundo, piso, luz, camera, girar }
   Objeto: { t, nome, p: [x,y,z] m, r: [x,y,z] graus, e: [x,y,z] escala, ...campos do tipo }
     t = "peca"  (material do LABQUIM: id, op { cor, nivel, leitura })
         "mol"   (molécula: atomos [[el,x,y,z]...], lig [[a,b,ordem]...], estilo)
         "subst" (substância: forma, cor, cor2)
         "img"   (imagem: foto, modo, alt)      "glb" (modelo enviado: arq, alt)
         "forma" (forma simples: forma, cor, mat)   "texto" (txt, cor, fundo)
         "nucleo" (núcleo atômico do RadioLab 3D: A, Z, simbolo, estilo "bolas" | "blocos", rotulo)
   ========================================================= */
import * as THREE from "three";
import { M, fis, std, mesh, grupo, lathe, cil, caixa, esfera, tubo, curva, sorteio, texGranulado, textura, tela2d, vidroMat, FONTE3D } from "../../vidrariasequipamentos/js/base3d.js?v=20261231a";
import { peca, daImagem, temModelo } from "../../vidrariasequipamentos/js/modelos3d.js?v=20261231a";

const PI = Math.PI, API = new URL("../../api/estudio3d.php", import.meta.url).href;
export const urlFoto = n => new URL("../../api/geptec-foto.php?id=" + n, import.meta.url).href;
const num = c => typeof c === "number" ? c : parseInt(String(c || "#cccccc").replace("#", ""), 16);
const limite = (v, a, b, padrao) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : padrao;

/* ---------- moléculas (bolas e varetas, espaço cheio ou varetas) · 1 Å = 2,5 cm ---------- */
const COR_EL = { H: 0xf4f6fb, C: 0x3a3f47, N: 0x3563e8, O: 0xe5352d, F: 0x6fd67f, Cl: 0x2fbf52, Br: 0x9c2f22, I: 0x7a34b8, S: 0xf2cf2a, P: 0xf08a1c, Na: 0xab5cf2, K: 0x8f40d4, Li: 0xcc80ff, Mg: 0x5fc22a, Ca: 0x3dcf3d, B: 0xffb5a0, Be: 0x9bd16b, Al: 0xbfa6a6, Si: 0xd9b98a, Fe: 0xe06633, Cu: 0xc88033, Zn: 0x7d80b0, Co: 0xf090a0, Ni: 0x50d050, Mn: 0x9c7ac7, Cr: 0x8a99c7, Ag: 0xc0c0c0, Au: 0xffd123, Se: 0xffa100, As: 0xbd80e3, Xe: 0x429eb0, Kr: 0x5cb8d1, Sb: 0x9e63b5, Te: 0xd47a00, Pt: 0xd0d0e0, Hg: 0xb8b8d0, Pb: 0x575961, Sn: 0x668080, Ba: 0x00c900, Sr: 0x00ff00, Ti: 0xbfc2c7, He: 0xd9ffff, Ne: 0xb3e3f5, Ar: 0x80d1e3 };
const R_EL = { H: 0.31, C: 0.76, N: 0.71, O: 0.66, F: 0.57, Cl: 1.02, Br: 1.2, I: 1.39, S: 1.05, P: 1.07, B: 0.84, Be: 0.96, Na: 1.66, K: 2.03, Li: 1.28, Mg: 1.41, Ca: 1.76, Al: 1.21, Si: 1.11, Se: 1.2, As: 1.19, Xe: 1.4, Kr: 1.16 };
const R_VDW = { H: 1.1, C: 1.7, N: 1.55, O: 1.52, F: 1.47, Cl: 1.75, Br: 1.85, I: 1.98, S: 1.8, P: 1.8, Na: 2.27, K: 2.75, Si: 2.1, B: 1.92 };
const raioCov = e => R_EL[e] || 1.3;
const ANG = 0.025;
const atomoMat = cor => fis({ color: cor, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.15 });

export function molecula({ atomos = [], lig = [], estilo = "bolas" }){
  const g = new THREE.Group(), mats = new Map(), geos = new Map(), V = a => new THREE.Vector3(a[1], a[2], a[3]).multiplyScalar(ANG);
  const matDe = el => { if (!mats.has(el)) mats.set(el, atomoMat(COR_EL[el] ?? 0xe06fb0)); return mats.get(el); };
  const raio = el => (estilo === "cheio" ? (R_VDW[el] || 1.9) : estilo === "varetas" ? 0.16 : 0.2 + 0.28 * raioCov(el)) * ANG;
  const seg = atomos.length > 80 ? 20 : 40;
  atomos.forEach(a => {
    if (!geos.has(a[0])) geos.set(a[0], new THREE.SphereGeometry(raio(a[0]), seg, Math.round(seg * 0.7)));
    const m = mesh(geos.get(a[0]), matDe(a[0])); m.position.copy(V(a)); g.add(m);
  });
  if (estilo !== "cheio") {
    const cinza = atomoMat(0xb9c0c8), centro = new THREE.Vector3(); atomos.forEach(a => centro.add(V(a))); centro.multiplyScalar(1 / Math.max(1, atomos.length));
    lig.forEach(([a, b, ordem = 1]) => {
      const A = V(atomos[a]), B = V(atomos[b]), d = B.clone().sub(A), n = estilo === "varetas" ? 1 : Math.max(1, Math.min(3, Math.ceil(ordem - 0.01)));
      // ligações múltiplas lado a lado, no plano da molécula quando dá
      const fora = A.clone().add(B).multiplyScalar(0.5).sub(centro), lado = new THREE.Vector3().crossVectors(d, fora);
      if (lado.lengthSq() < 1e-12) lado.crossVectors(d, Math.abs(d.y) < Math.abs(d.x) ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0));
      const desl = new THREE.Vector3().crossVectors(lado, d).normalize(), r = (estilo === "varetas" ? 0.16 : n > 1 ? 0.07 : 0.11) * ANG, meio = A.clone().add(B).multiplyScalar(0.5);
      for (let i = 0; i < n; i++) {
        const o = desl.clone().multiplyScalar((i - (n - 1) / 2) * 0.22 * ANG);
        [[A, estilo === "varetas" ? matDe(atomos[a][0]) : cinza], [B, estilo === "varetas" ? matDe(atomos[b][0]) : cinza]].forEach(([P, m]) => g.add(tubo(P.clone().add(o).toArray(), meio.clone().add(o).toArray(), r, m, 16)));
      }
    });
  }
  return g;
}
/* lê molécula em SDF/MOL (V2000) ou XYZ (as ligações do XYZ saem da distância entre os átomos) */
export function lerMolecula(txt){
  const L = String(txt).replace(/\r/g, "").split("\n"), limpo = s => { s = s.trim(); return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); };
  const k = L.findIndex(l => /V2000\s*$/.test(l));
  let atomos = [], lig = [];
  if (k >= 0) {
    const na = +L[k].slice(0, 3), nb = +L[k].slice(3, 6);
    for (let i = 1; i <= na; i++) { const l = L[k + i] || ""; atomos.push([limpo(l.slice(31, 34)), +l.slice(0, 10), +l.slice(10, 20), +l.slice(20, 30)]); }
    for (let i = 1; i <= nb; i++) { const l = L[k + na + i] || "", o = +l.slice(6, 9); lig.push([+l.slice(0, 3) - 1, +l.slice(3, 6) - 1, o === 4 ? 1.5 : o || 1]); }
  } else {
    const ini = /^\s*\d+\s*$/.test(L[0] || "") ? 2 : 0;
    for (const l of L.slice(ini)) { const m = l.trim().split(/[\s,;]+/); if (m.length >= 4 && /^[A-Za-z]{1,2}$/.test(m[0]) && m.slice(1, 4).every(x => Number.isFinite(+x))) atomos.push([limpo(m[0]), +m[1], +m[2], +m[3]]); }
    for (let i = 0; i < atomos.length; i++) for (let j = i + 1; j < atomos.length; j++) { const a = atomos[i], b = atomos[j], d = Math.hypot(a[1] - b[1], a[2] - b[2], a[3] - b[3]); if (d > 0.4 && d < raioCov(a[0]) + raioCov(b[0]) + 0.4) lig.push([i, j, 1]); }
  }
  if (!atomos.length || atomos.some(a => !a.slice(1).every(Number.isFinite))) throw new Error("Não reconheci o texto. Cole um arquivo SDF, MOL ou XYZ.");
  if (atomos.length > 400) throw new Error("Molécula grande demais (máximo de 400 átomos).");
  atomos = atomos.map(([e, ...p]) => [e, ...p.map(x => +x.toFixed(3))]);
  return { atomos, lig: lig.filter(([a, b]) => atomos[a] && atomos[b]) };
}

/* ---------- substâncias fora do frasco ---------- */
function monte(cor, cor2, brilho){   // pó em monte, com relevo
  const r = sorteio(19), geo = new THREE.SphereGeometry(0.03, 72, 36, 0, 2 * PI, 0, PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), q = Math.hypot(x, z) / 0.03, alt = Math.pow(Math.max(0, 1 - q), 1.15) * 0.016;
    const on = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7), gr = (r() - 0.5) * 0.0009 * (q < 0.98 ? 1 : 0);
    p.setXYZ(i, x * on + gr, Math.max(0, alt + gr + 0.0012 * (1 - q) * Math.sin(a * 5 + q * 9)), z * on + gr);
  }
  geo.computeVertexNormals();
  const hex = "#" + cor.toString(16).padStart(6, "0"), c = new THREE.Color(cor), esc = "#" + c.clone().multiplyScalar(0.72).getHexString(), cla = "#" + (cor2 !== undefined ? new THREE.Color(cor2) : c.clone().lerp(new THREE.Color(0xffffff), 0.35)).getHexString();
  const m = std({ map: texGranulado(hex, [esc, cla, hex], 3, 5000), roughness: brilho ? 0.45 : 0.95 }), g = grupo(mesh(geo, m));
  for (let i = 0; i < 60; i++) { const a = r() * 2 * PI, d = 0.029 + r() * 0.012; g.add(esfera(0.0003 + r() * 0.0005, m, Math.cos(a) * d, 0.0003, Math.sin(a) * d, 6)); }
  return g;
}
function cristais(cor, tipo, opaco){
  const r = sorteio(31), g = new THREE.Group(), m = fis({ color: cor, roughness: 0.08, clearcoat: 1, transparent: !opaco, opacity: opaco ? 1 : 0.82, flatShading: true, side: THREE.DoubleSide, metalness: opaco ? 0.35 : 0 });
  for (let i = 0; i < 46; i++) {
    const a = r() * 2 * PI, d = Math.sqrt(r()) * 0.026, t = (0.0035 + r() * 0.005) * (1.25 - d / 0.04), geo = tipo === "cubo" ? new THREE.BoxGeometry(t, t, t) : tipo === "agulha" ? new THREE.CylinderGeometry(t * 0.16, t * 0.2, t * 3, 6) : new THREE.OctahedronGeometry(t * 0.75);
    const o = mesh(geo, m); if (tipo !== "cubo" && tipo !== "agulha") o.scale.set(1, 1.5, 0.75);
    o.position.set(Math.cos(a) * d, t * 0.45 + Math.max(0, 0.013 - d * 0.55) * r(), Math.sin(a) * d); o.rotation.set(r() * PI, r() * PI, r() * PI); g.add(o);
  }
  return g;
}
function metal(cor, tipo){
  const m = std({ color: cor, metalness: 1, roughness: tipo === "gota" ? 0.04 : 0.28 }), r = sorteio(47);
  if (tipo === "gota") { const g = new THREE.Group(); [[0, 0, 0.011], [0.019, 0.006, 0.0055], [-0.015, 0.012, 0.004], [0.006, -0.018, 0.003]].forEach(([x, z, t]) => { const e = esfera(t, m, x, t * 0.62, z, 48); e.scale.y = 0.62; g.add(e); }); return g; }
  if (tipo === "fita") { const c = new THREE.CatmullRomCurve3(Array.from({ length: 22 }, (_, i) => { const a = i / 21 * 5 * PI, R = 0.005 + i * 0.0007; return new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R); })), N = 260, pos = [], ix = []; for (let i = 0; i <= N; i++) { const p = c.getPoint(i / N); pos.push(p.x, 0, p.z, p.x, 0.0035, p.z); if (i < N) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(ix); geo.computeVertexNormals(); m.side = THREE.DoubleSide; return grupo(mesh(geo, m)); }
  if (tipo === "barra") { const s = new THREE.Shape([[-0.014, 0], [0.014, 0], [0.0105, 0.012], [-0.0105, 0.012]].map(([x, y]) => new THREE.Vector2(x, y))), geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 4 }); geo.translate(0, 0.0012, -0.025); geo.rotateY(PI / 2); return grupo(mesh(geo, m)); }
  const g = new THREE.Group(); m.flatShading = true;   // raspas e grânulos
  for (let i = 0; i < 26; i++) { const a = r() * 2 * PI, d = Math.sqrt(r()) * 0.022, t = 0.002 + r() * 0.0035, o = mesh(new THREE.IcosahedronGeometry(t, 1), m); o.scale.set(1.3, 0.75, 1); o.position.set(Math.cos(a) * d, t * 0.7 + Math.max(0, 0.008 - d * 0.4) * r(), Math.sin(a) * d); o.rotation.set(r() * PI, r() * PI, 0); g.add(o); }
  return g;
}
function gelo(cor){
  const g = new THREE.Group(), m = fis({ color: cor, roughness: 0.12, transparent: true, opacity: 0.42, clearcoat: 1, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false }), nuc = fis({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.9, depthWrite: false });
  [[0, 0, 0, 0.1], [0.026, 0, 0.006, 0.7], [0.01, 0, 0.028, -0.4], [0.012, 0.021, 0.01, 0.5]].forEach(([x, y, z, a]) => { const c = caixa(0.021, 0.02, 0.021, m, x, y, z, 0.004); c.rotation.y = a; const n = esfera(0.006, nuc, x, y + 0.01, z, 20); n.scale.y = 1.3; g.add(c, n); });
  return g;
}
function vapor(cor){
  const cv = tela2d(128, 128), c = cv.getContext("2d"), gr = c.createRadialGradient(64, 64, 0, 64, 64, 62); gr.addColorStop(0, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  const t = textura(cv), r = sorteio(61), g = new THREE.Group();
  for (let i = 0; i < 26; i++) { const k = i / 25, m = new THREE.SpriteMaterial({ map: t, color: cor, transparent: true, opacity: 0.5 * (1 - k * 0.8), depthWrite: false, rotation: r() * PI }), s = new THREE.Sprite(m), L = 0.018 + k * 0.05; s.scale.set(L, L, 1); s.position.set(Math.sin(k * 7) * 0.008 + (r() - 0.5) * 0.02 * (0.3 + k), 0.008 + k * 0.1, (r() - 0.5) * 0.02 * (0.3 + k)); g.add(s); }
  return g;
}
function chama(cor){
  const c = new THREE.Color(cor), f = (o, k) => new THREE.MeshBasicMaterial({ color: c.clone().lerp(new THREE.Color(0xffffff), k), transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  return grupo(lathe(curva([[0.005, 0], [0.0115, 0.016], [0.0105, 0.038], [0.0055, 0.064], [0, 0.086]]), f(0.34, 0), 40), lathe(curva([[0.0045, 0], [0.0085, 0.013], [0.007, 0.032], [0.0032, 0.05], [0, 0.063]]), f(0.45, 0.25), 40), lathe(curva([[0.004, 0], [0.005, 0.01], [0.0025, 0.026], [0, 0.036]]), f(0.75, 0.7), 40));
}
function gota(cor){ return grupo(lathe(curva([[0, 0], [0.006, 0.0015], [0.0095, 0.008], [0.0065, 0.018], [0.0015, 0.0275], [0, 0.0295]], 10), M.liquido(cor, 0.8), 56)); }
export function substancia(o){
  const c = num(o.cor), c2 = o.cor2 === undefined ? undefined : num(o.cor2), [f, tipo] = String(o.forma).split(":");
  return f === "po" ? monte(c, c2) : f === "cristais" ? cristais(c, tipo, o.opaco) : f === "metal" ? metal(c, tipo) : f === "gelo" ? gelo(c) : f === "vapor" ? vapor(c) : f === "chama" ? chama(c) : gota(c);
}

/* ---------- formas simples e letreiros ---------- */
const MATS = {
  plastico: c => fis({ color: c, roughness: 0.38, clearcoat: 0.3 }), fosco: c => std({ color: c, roughness: 0.95 }), metal: c => std({ color: c, metalness: 1, roughness: 0.24 }),
  vidro: c => vidroMat({ cor: c, opacidade: 0.2, borda: 0.75 }), porcelana: c => fis({ color: c, roughness: 0.2, clearcoat: 0.9 }), madeira: () => M.madeira(), luz: c => std({ color: c, emissive: c, emissiveIntensity: 1 })
};
function forma(o){
  const m = (MATS[o.mat] || MATS.plastico)(num(o.cor)), T = THREE;
  const f = { cubo: () => caixa(0.08, 0.08, 0.08, m, 0, 0, 0, 0.004), caixa: () => caixa(0.2, 0.02, 0.12, m, 0, 0, 0, 0.004), esfera: () => esfera(0.04, m, 0, 0.04, 0, 64), cilindro: () => cil(0.035, 0.035, 0.09, m, 0, 64), cone: () => mesh(new T.ConeGeometry(0.04, 0.09, 64), m),
    anel: () => mesh(new T.TorusGeometry(0.04, 0.011, 24, 80), m), piramide: () => mesh(new T.ConeGeometry(0.055, 0.085, 4), m), tubo: () => lathe([[0.03, 0], [0.035, 0], [0.035, 0.1], [0.03, 0.1], [0.03, 0]], m, 64), seta: () => grupo(cil(0.006, 0.006, 0.09, m, 0, 28), (() => { const p = mesh(new T.ConeGeometry(0.016, 0.034, 40), m); p.position.y = 0.107; return p; })()) };
  return grupo((f[o.forma] || f.cubo)());
}
function letreiro(o){
  const linhas = String(o.txt || "Texto").slice(0, 300).split("\n").slice(0, 8), px = 96, F = `700 ${px}px ${FONTE3D}`, m0 = tela2d(8, 8).getContext("2d"); m0.font = F;
  const W = Math.min(4000, Math.max(...linhas.map(l => m0.measureText(l).width)) + px * 1.1), H = linhas.length * px * 1.25 + px * 0.6, cv = tela2d(W, H), c = cv.getContext("2d");
  if (o.fundo) { c.fillStyle = o.fundo; c.beginPath(); c.roundRect(0, 0, W, H, px * 0.35); c.fill(); }
  c.font = F; c.fillStyle = o.cor || "#14213d"; c.textAlign = "center"; c.textBaseline = "middle"; linhas.forEach((l, i) => c.fillText(l, W / 2, px * 0.3 + px * 1.25 * (i + 0.5), W - px * 0.6));
  const k = 0.03 / (px * 1.25), p = mesh(new THREE.PlaneGeometry(W * k, H * k), new THREE.MeshBasicMaterial({ map: textura(cv), transparent: true, side: THREE.DoubleSide, toneMapped: false, alphaTest: 0.02 })); p.position.y = H * k / 2;
  return grupo(p);
}

/* ---------- imagens ---------- */
function imagem(o){
  const h = limite(o.alt, 0.02, 3, 0.2), url = urlFoto(+o.foto || 0);
  if (o.modo === "revolucao" || o.modo === "recorte") return daImagem(url, o.modo, h);
  const g = new THREE.Group(), prov = mesh(new THREE.PlaneGeometry(h, h), std({ color: 0xdfe5ea })); prov.position.y = h / 2; g.add(prov);
  g.userData.pronto = new THREE.TextureLoader().loadAsync(url).then(t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const w = h * t.image.width / t.image.height, m = std({ map: t, roughness: 0.5, transparent: true, side: THREE.DoubleSide, alphaTest: 0.02 }); g.remove(prov);
    if (o.modo === "caixa") { const d = w * 0.6, b = mesh(new THREE.BoxGeometry(w, h, d), [0, 1, 2, 3, 4, 5].map(i => i > 3 ? std({ map: t, roughness: 0.5 }) : std({ color: num(o.cor || "#f2f2ee"), roughness: 0.6 }))); b.position.y = h / 2; g.add(b); return; }
    const p = mesh(new THREE.PlaneGeometry(w, h), m); p.position.y = h / 2; g.add(p);
    if (o.modo === "quadro") { const b = Math.min(w, h) * 0.05, q = fis({ color: num(o.cor || "#3b2a1c"), roughness: 0.4, clearcoat: 0.4 }); p.position.set(0, h / 2 + b, b * 0.12); p.material.side = THREE.FrontSide;
      g.add(caixa(w + 2 * b, b, b, q, 0, 0), caixa(w + 2 * b, b, b, q, 0, h + b), caixa(b, h, b, q, -w / 2 - b / 2, b), caixa(b, h, b, q, w / 2 + b / 2, b), caixa(w, h, b * 0.2, std({ color: 0xffffff }), 0, b, -b * 0.1, 0)); }
  }).catch(() => {});
  return g;
}

/* ---------- modelos .glb ---------- */
const glbs = new Map();
async function leitorGlb(){
  const L = "../../vidrariasequipamentos/lib/three/addons/", [{ GLTFLoader }, { DRACOLoader }, { MeshoptDecoder }] = await Promise.all([import(L + "loaders/GLTFLoader.js"), import(L + "loaders/DRACOLoader.js"), import(L + "libs/meshopt_decoder.module.js")]);
  return new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(new URL(L + "libs/draco/", import.meta.url).href)).setMeshoptDecoder(MeshoptDecoder);
}
export function lerGlb(dados){ return leitorGlb().then(l => l.parseAsync(dados, "")).then(g => g.scene); }
export function modeloGlb(arq){
  if (!glbs.has(arq)) glbs.set(arq, fetch(API + "?arq=" + arq, { credentials: "same-origin" }).then(r => { if (!r.ok) throw new Error("Modelo não encontrado."); return r.arrayBuffer(); }).then(lerGlb).catch(e => { glbs.delete(arq); throw e; }));
  return glbs.get(arq);
}
function enviado(o){
  const h = limite(o.alt, 0.005, 5, 0.2), g = new THREE.Group(), prov = mesh(new THREE.BoxGeometry(h * 0.6, h, h * 0.6), std({ color: 0xbfc8d0, wireframe: true })); prov.position.y = h / 2; g.add(prov);
  g.userData.pronto = modeloGlb(+o.arq).then(m => { const c = m.clone(true), t = new THREE.Box3().setFromObject(c).getSize(new THREE.Vector3()); c.scale.multiplyScalar(h / (t.y || 1)); g.remove(prov); g.add(c); }).catch(() => {});
  return g;
}

/* ---------- núcleo atômico (RadioLab 3D) · modelo didático: 1 núcleon = esfera de 1 cm, fora de escala ---------- */
const SUP_N = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" }, SUB_N = { 0: "₀", 1: "₁", 2: "₂", 3: "₃", 4: "₄", 5: "₅", 6: "₆", 7: "₇", 8: "₈", 9: "₉" };
export function nucleo(o){
  const A = Math.round(limite(o.A, 1, 300, 4)), Z = Math.round(limite(o.Z, 0, A, Math.min(2, A))), N = A - Z, k = 0.02, g = new THREE.Group();
  const mp = fis({ color: 0xef4444, roughness: 0.32, clearcoat: 0.6 }), mn = fis({ color: 0x00a9e0, roughness: 0.32, clearcoat: 0.6 }), geo = new THREE.SphereGeometry(0.5 * k, 28, 20);
  let pos;
  if (o.estilo === "blocos") {
    const lado = (q, x0) => Array.from({ length: q }, (_, i) => new THREE.Vector3(x0 + (i % 10) * 0.62, (Math.floor(i / 10) % 10) * 0.62, -Math.floor(i / 100) * 0.7));
    pos = [...lado(Z, -6.6), ...lado(N, 0.6)];
  } else {
    /* os mesmos pontos do RadioLab: sorteio com semente fixa e afastamento até quase não se sobreporem */
    const R = 0.62 * Math.cbrt(A); let s = 2463534242 ^ A; const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
    pos = []; for (let i = 0; i < A; i++) { let x, y, z; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; } while (x * x + y * y + z * z > 1); pos.push(new THREE.Vector3(x * R, y * R, z * R)); }
    for (let it = 0; it < 40; it++) {
      for (let a = 0; a < A; a++) for (let b = a + 1; b < A; b++) { const pa = pos[a], pb = pos[b], dx = pb.x - pa.x, dy = pb.y - pa.y, dz = pb.z - pa.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < 0.9216 && d2 > 1e-9) { const d = Math.sqrt(d2), f = (0.96 - d) / d * 0.5; pa.x -= dx * f; pa.y -= dy * f; pa.z -= dz * f; pb.x += dx * f; pb.y += dy * f; pb.z += dz * f; } }
      for (const q of pos) { const L = q.length(); if (L > R) q.multiplyScalar(R / L); else q.multiplyScalar(0.995); }
    }
    /* prótons espalhados pelo núcleo (ordem sorteada com semente fixa) */
    const ordem = pos.map((p, i) => [rnd(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]); pos = ordem;
  }
  pos.forEach((p, i) => { const m = mesh(geo, i < Z ? mp : mn); m.position.copy(p).multiplyScalar(k); g.add(m); });
  if (o.rotulo !== false) {
    const txt = `${String(A).replace(/\d/g, c => SUP_N[c])}${String(Z).replace(/\d/g, c => SUB_N[c])}${String(o.simbolo || "X").slice(0, 3)}`;
    const b = new THREE.Box3().setFromObject(g), l = letreiro({ txt, cor: "#ffffff", fundo: "rgba(16,37,59,0.88)" }); l.position.set((b.min.x + b.max.x) / 2, b.max.y + 0.01, (b.min.z + b.max.z) / 2); g.add(l);
  }
  return g;
}

/* ---------- objeto e cena ---------- */
const BRUTO = { peca: o => temModelo(o.id) ? peca(o.id, opcoes(o.op)) : grupo(caixa(0.05, 0.05, 0.05, M.plastico(0xcccccc))), mol: molecula, subst: substancia, img: imagem, glb: enviado, forma, texto: letreiro, nucleo };
const opcoes = (op = {}) => ({ ...(op.cor ? { cor: num(op.cor) } : {}), ...(op.nivel === undefined ? {} : { nivel: +op.nivel }), ...(op.leitura ? { leitura: op.leitura } : {}) });
/* objeto com a base em y = 0 e centrado; quando o conteúdo chega depois, userData.pronto avisa */
export function criarObjeto(o){
  const miolo = (BRUTO[o.t] || BRUTO.forma)(o), g = new THREE.Group(); g.name = o.nome || o.t;
  const assentar = () => {
    const pai = g.parent; g.remove(miolo); miolo.position.set(0, 0, 0); miolo.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(miolo, true), c = b.getCenter(new THREE.Vector3()), t = b.getSize(new THREE.Vector3());
    miolo.position.set(-c.x, -b.min.y, -c.z); g.add(miolo); g.userData.tamanho = t; if (pai) g.updateMatrixWorld(true);
  };
  assentar();
  if (miolo.userData.pronto) g.userData.pronto = miolo.userData.pronto.then(assentar);
  return g;
}
export function posicionar(g, o){
  const n = (v, i, d) => Number.isFinite(+v?.[i]) ? +v[i] : d, G = PI / 180;
  g.position.set(n(o.p, 0, 0), n(o.p, 1, 0), n(o.p, 2, 0)); g.rotation.set(n(o.r, 0, 0) * G, n(o.r, 1, 0) * G, n(o.r, 2, 0) * G); g.scale.set(n(o.e, 0, 1) || 1, n(o.e, 1, 1) || 1, n(o.e, 2, 1) || 1);
  g.visible = !o.oculto; return g;
}
export function montarCena(d){
  const g = new THREE.Group(), l = (d.objetos || []).filter(o => !o.oculto).map(o => posicionar(criarObjeto(o), o)); l.forEach(o => g.add(o));
  g.userData.pronto = Promise.all(l.map(o => o.userData.pronto)); return g;
}
const pedidos = new Map();
export function buscarCena(id, editar = false){
  const k = id + (editar ? "e" : "");
  if (!pedidos.has(k) || editar) pedidos.set(k, fetch(`${API}?id=${+id}${editar ? "&editar=1" : ""}`, { credentials: "same-origin" }).then(r => r.json()).then(j => { if (String(j.success) !== "true") throw new Error(j.message || "Cena não encontrada."); return j.cena; }).catch(e => { pedidos.delete(k); throw e; }));
  return pedidos.get(k);
}
/* a cena mudou no servidor: busca de novo na próxima vez */
export function esquecerCena(id){ pedidos.delete(String(id)); pedidos.delete(id + "e"); }
/* cena publicada → grupo pronto (usado pelo LABQUIM, RA e RV) */
export async function carregarCena(id){ const c = await buscarCena(id), g = montarCena(c.dados); await g.userData.pronto; return g; }
