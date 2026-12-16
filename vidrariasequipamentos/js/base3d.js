/* =========================================================
   LABQUIM e Estúdio 3D · peças comuns dos modelos: materiais, formas, vidro, graduação, visor digital e luz.
   Tudo em METROS. Usado por modelos3d.js (vidrarias), equip3d.js (equipamentos) e ../../3d/ (Estúdio 3D).
   ========================================================= */
import * as THREE from "three";
import { RoundedBoxGeometry } from "../lib/three/addons/geometries/RoundedBoxGeometry.js";

const PI = Math.PI;
const V2 = THREE.Vector2, V3 = THREE.Vector3;

/* ---------- materiais (cache) ---------- */
const cache = new Map();
export function mat(chave, fazer){ if (!cache.has(chave)) cache.set(chave, fazer()); return cache.get(chave); }
export const std = o => new THREE.MeshStandardMaterial(o);
export const fis = o => new THREE.MeshPhysicalMaterial(o);

/* Vidro: transparente de frente e mais visível nas bordas e nos reflexos, como o vidro de verdade.
   Não usa "transmission" (pesado e incompatível com a tela dividida da RV): vale igual no visor, na RA e na RV. */
export function vidroMat({ cor = 0xf2fbff, opacidade = 0.07, borda = 0.62, forca = 2.6 } = {}){
  const m = fis({ color: cor, transparent: true, opacity: opacidade, roughness: 0.03, metalness: 0, envMapIntensity: 1.25, side: THREE.DoubleSide, depthWrite: false });
  m.userData.vidro = true;
  m.onBeforeCompile = s => {
    s.uniforms.uBorda = { value: borda }; s.uniforms.uForca = { value: forca };
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uBorda; uniform float uForca;")
      .replace("#include <opaque_fragment>", `
        float gFr = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), uForca);
        float gBr = dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(0.3333));
        diffuseColor.a = clamp(mix(diffuseColor.a, uBorda, gFr) + gBr * 0.55, 0.0, 1.0);
        outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.50, 0.60, 0.66), gFr);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "vidroGEPTEC";
  return m;
}
export const M = {
  vidro: () => mat("vidro", () => vidroMat()),
  vidroGrosso: () => mat("vidroG", () => vidroMat({ cor: 0xe6f5f7, opacidade: 0.12, borda: 0.72, forca: 2.1 })),
  lamina: () => mat("lamina", () => vidroMat({ cor: 0xeaf7f5, opacidade: 0.06, borda: 0.4, forca: 3 })),
  fioVidro: () => mat("fioV", () => fis({ color: 0x8fbfb4, transparent: true, opacity: 0.55, roughness: 0.1 })),
  borda: () => mat("borda", () => fis({ color: 0xcfe6ee, transparent: true, opacity: 0.5, roughness: 0.05 })),
  liquido: (c = 0x19b3a2, o = 0.74) => mat("liq" + c + o, () => fis({ color: c, transparent: true, opacity: o, roughness: 0.04, clearcoat: 0.6, depthWrite: false })),
  porcelana: () => mat("porc", () => fis({ color: 0xfbfaf6, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.08, side: THREE.DoubleSide })),
  porcelanaFosca: () => mat("porcF", () => std({ color: 0xece7db, roughness: 0.9 })),
  metal: () => mat("metal", () => std({ color: 0xd3d6da, metalness: 1, roughness: 0.22, side: THREE.DoubleSide })),
  escovado: () => mat("escov", () => std({ color: 0xc9ccd0, metalness: 0.95, roughness: 0.38 })),
  ferro: () => mat("ferro", () => std({ color: 0x3b4048, metalness: 0.7, roughness: 0.45 })),
  latao: () => mat("latao", () => std({ color: 0xd0a24c, metalness: 1, roughness: 0.26 })),
  madeira: () => mat("madeira", () => std({ map: texMadeira(), color: 0xffffff, roughness: 0.62 })),
  cortica: () => mat("cortica", () => std({ map: texGranulado("#b98550", ["#8f6034", "#d3a36c", "#7a4f28"]), roughness: 0.95 })),
  borracha: (c = 0x2a2a2e) => mat("bor" + c, () => std({ color: c, roughness: 0.78 })),
  plastico: (c = 0xffffff, o = 1) => mat("pl" + c + o, () => fis({ color: c, roughness: 0.38, clearcoat: 0.25, clearcoatRoughness: 0.35, transparent: o < 1, opacity: o, side: THREE.DoubleSide, depthWrite: o >= 1 })),
  tinta: () => mat("tinta", () => std({ color: 0x1b2540, roughness: 0.6 })),
  tela: (c = 0x0f3b2e) => mat("tela" + c, () => std({ color: c, roughness: 0.3, emissive: c, emissiveIntensity: 0.6 })),
  chama: (c, o) => mat("ch" + c + o, () => std({ color: c, emissive: c, emissiveIntensity: 1.2, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide })),
  tecido: (c = 0xffffff) => mat("tec" + c, () => std({ color: c, roughness: 0.95, side: THREE.DoubleSide }))
};

/* ---------- texturas desenhadas na hora ---------- */
export function tela2d(w, h){ const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; }
export function textura(cv, repete = 0){
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repete) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repete, repete); }
  return t;
}
/* sorteio com semente: a textura sai sempre igual */
export function sorteio(s = 7){ return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function texMadeira(){
  const c = tela2d(512, 512), g = c.getContext("2d"), r = sorteio(11);
  g.fillStyle = "#c9975f"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 150; i++) {
    const y = r() * 512, a = 3 + r() * 9; g.strokeStyle = r() > 0.45 ? `rgba(120,74,34,${0.08 + r() * 0.2})` : `rgba(233,194,142,${0.1 + r() * 0.2})`; g.lineWidth = 0.6 + r() * 2.4;
    g.beginPath(); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 512 * 2 * PI + i) * a); g.stroke();
  }
  return textura(c, 1);
}
export function texGranulado(base, cores, repete = 1, n = 1500){
  const c = tela2d(256, 256), g = c.getContext("2d"), r = sorteio(5);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < n; i++) { g.fillStyle = cores[Math.floor(r() * cores.length)]; g.globalAlpha = 0.25 + r() * 0.4; g.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 3); }
  g.globalAlpha = 1; return textura(c, repete);
}

/* ---------- formas ---------- */
export const mesh = (geo, m) => new THREE.Mesh(geo, m);
export const grupo = (...filhos) => { const g = new THREE.Group(); filhos.flat().filter(Boolean).forEach(f => g.add(f)); return g; };
export function lathe(pts, m, seg = 64){ return mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new V2(Math.max(r, 0), y)), seg), m); }
/* cilindro com a base em y; os maiores ganham um filete (borda arredondada) que pega a luz */
export function cil(rt, rb, h, m, y = 0, seg = 40, x = 0, z = 0, aberto = false){
  const f = Math.min(h * 0.22, Math.min(rt, rb) * 0.16, 0.0025);
  const o = !aberto && seg >= 24 && f > 0.0003
    ? mesh(new THREE.LatheGeometry([[0, 0], [rb - f, 0], [rb - f * 0.3, f * 0.3], [rb, f], [rt, h - f], [rt - f * 0.3, h - f * 0.3], [rt - f, h], [0, h]].map(([a, b]) => new V2(a, b - h / 2)), seg), m)
    : mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, aberto), m);
  o.position.set(x, y + h / 2, z); return o;
}
/* caixa com a base em y e cantos arredondados (r automático) */
export function caixa(w, h, d, m, x = 0, y = 0, z = 0, r = null){
  const menor = Math.min(w, h, d), raio = r === null ? Math.min(menor * 0.16, 0.006) : Math.min(r, menor / 2 - 1e-6);
  const o = mesh(menor < 0.0025 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, raio > 0.004 ? 4 : 2, raio), m);
  o.position.set(x, y + h / 2, z); return o;
}
export function esfera(r, m, x = 0, y = 0, z = 0, seg = 32){ const o = mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), m); o.position.set(x, y, z); return o; }
export function anel(R, r, m, y = 0, x = 0, z = 0, arco = 2 * PI){ const o = mesh(new THREE.TorusGeometry(R, r, 12, 56, arco), m); o.rotation.x = PI / 2; o.position.set(x, y, z); return o; }
/* tubo reto entre dois pontos */
export function tubo(a, b, r, m, seg = 20){
  const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
  const o = mesh(new THREE.CylinderGeometry(r, r, L, seg), m);
  o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
  return o;
}
/* mangueira ou fio: curva suave pelos pontos */
export function fio(pontos, r, m, seg = 48){ return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos.map(p => new V3(...p))), seg, r, 12), m); }
/* corpo com perfil lateral [[z, y], ...] e largura w em x, com as quinas chanfradas */
export function perfil(pts, w, m, ch = 0.004){
  const s = new THREE.Shape(pts.map(([z, y]) => new V2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * ch, bevelEnabled: ch > 0, bevelThickness: ch, bevelSize: ch, bevelOffset: -ch, bevelSegments: 4, curveSegments: 12 });
  g.translate(0, 0, -(w - 2 * ch) / 2); g.rotateY(-PI / 2);
  return mesh(g, m);
}
/* botão giratório de frente para +z */
export function botaoGiro(r, h, m, x, y, z, marca = 0xffffff){
  const g = grupo(cil(r, r * 1.12, h, m, 0, 40));
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; g.add(tubo([Math.cos(a) * r, h * 0.12, Math.sin(a) * r], [Math.cos(a) * r, h * 0.9, Math.sin(a) * r], r * 0.045, m, 6)); }
  g.add(caixa(r * 0.14, h * 0.06, r * 0.75, M.plastico(marca), 0, h * 0.98, -r * 0.5));
  g.rotation.x = PI / 2; g.position.set(x, y, z); return g;
}
export const pes = (dx, dz, r = 0.011, h = 0.012, x = 0, z = 0) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cil(r, r * 0.86, h, M.borracha(), 0, 28, x + a * dx, z + b * dz));

/* adesivo: plano com um desenho feito em canvas. desenhar(g, W, H) */
export function adesivo(w, h, desenhar, { px = 9000, brilho = 0, rug = 0.45 } = {}){
  const k = Math.min(px, 1200 / Math.max(w, h)), cv = tela2d(Math.max(8, w * k), Math.max(8, h * k));
  desenhar(cv.getContext("2d"), cv.width, cv.height);
  const t = textura(cv), m = std({ map: t, transparent: true, roughness: rug, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  if (brilho) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = t; m.emissiveIntensity = brilho; }
  return mesh(new THREE.PlaneGeometry(w, h), m);
}
export const FONTE3D = "'Segoe UI','Helvetica Neue',Arial,sans-serif";
export function escrito(txt, w, h, { cor = "#33404f", peso = 700, alinha = "center" } = {}){
  return adesivo(w, h, (g, W, H) => {
    g.fillStyle = cor; g.textAlign = alinha; g.textBaseline = "middle"; let t = H * 0.82;
    g.font = `${peso} ${t}px ${FONTE3D}`; const l = g.measureText(txt).width; if (l > W * 0.98) { t *= W * 0.98 / l; g.font = `${peso} ${t}px ${FONTE3D}`; }
    g.fillText(txt, alinha === "left" ? 0 : W / 2, H * 0.53);
  });
}
/* algarismos de sete segmentos */
const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g", " ": "", E: "afged", r: "eg", C: "afed", P: "abfge", H: "fbgec", L: "fed", o: "cdeg", n: "ceg" };
export function seteSeg(g, txt, x, y, h, cor, apagado = null){
  const w = h * 0.52, e = h * 0.1, p = e * 0.35;
  const hz = (x0, y0) => { g.beginPath(); g.moveTo(x0 + p, y0); g.lineTo(x0 + p + e / 2, y0 - e / 2); g.lineTo(x0 + w - p - e / 2, y0 - e / 2); g.lineTo(x0 + w - p, y0); g.lineTo(x0 + w - p - e / 2, y0 + e / 2); g.lineTo(x0 + p + e / 2, y0 + e / 2); g.fill(); };
  const vt = (x0, y0) => { const a = h / 2; g.beginPath(); g.moveTo(x0, y0 + p); g.lineTo(x0 + e / 2, y0 + p + e / 2); g.lineTo(x0 + e / 2, y0 + a - p - e / 2); g.lineTo(x0, y0 + a - p); g.lineTo(x0 - e / 2, y0 + a - p - e / 2); g.lineTo(x0 - e / 2, y0 + p + e / 2); g.fill(); };
  const D = { a: () => hz(x, y), g: () => hz(x, y + h / 2), d: () => hz(x, y + h), f: () => vt(x, y), b: () => vt(x + w, y), e: () => vt(x, y + h / 2), c: () => vt(x + w, y + h / 2) };
  for (const c of String(txt)) {
    if (/[.,:]/.test(c)) {
      g.fillStyle = cor; const q = e * 0.92;
      if (c === ":") { g.fillRect(x - w * 0.2, y + h * 0.28, q, q); g.fillRect(x - w * 0.2, y + h * 0.66, q, q); x += w * 0.2; }
      else { g.beginPath(); g.arc(x - w * 0.31, y + h, q, 0, 2 * PI); g.fill(); }
      continue;
    }
    if (apagado) { g.fillStyle = apagado; [..."abcdefg"].forEach(s => D[s]()); }
    g.fillStyle = cor; [...(SEG[c] || "")].forEach(s => D[s]());
    x += w * 1.62;
  }
}
const largSeg = (txt, h) => [...String(txt)].reduce((t, c) => t + (/[.,]/.test(c) ? 0 : c === ":" ? h * 0.104 : h * 0.842), 0) - h * 0.322;
/* visor digital. tipo: "lcd" (cinza-esverdeado, dígitos escuros) | "azul" | "verm" | "verde" (dígitos acesos) */
export function visorDigital(w, h, texto, { tipo = "lcd", unidade = "", cima = "" } = {}){
  const T = { lcd: ["#c3cdbd", "#aab6a4", "#161c18", "rgba(0,0,0,.05)"], azul: ["#1c5fd0", "#1549a8", "#f2f8ff", "rgba(255,255,255,.07)"], verm: ["#1a0709", "#100405", "#ff4436", "rgba(255,70,50,.09)"], verde: ["#06170e", "#04100a", "#4dff8e", "rgba(80,255,140,.08)"] }[tipo];
  return adesivo(w, h, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, T[1]); gr.addColorStop(0.35, T[0]); gr.addColorStop(1, T[0]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    let a = H * (cima ? 0.5 : 0.62);
    const medir = () => { g.font = `700 ${a * 0.62}px ${FONTE3D}`; return unidade ? g.measureText(unidade).width + a * 0.35 : 0; };
    const tot = medir() + largSeg(texto, a); if (tot > W * 0.88) a *= W * 0.88 / tot;
    const lu = medir(), l = largSeg(texto, a), x0 = W * 0.94 - lu - l, y0 = cima ? H * 0.36 : (H - a) / 2;
    g.save(); g.transform(1, 0, -0.06, 1, (y0 + a / 2) * 0.06, 0); seteSeg(g, texto, x0, y0, a, T[2], T[3]); g.restore();
    g.fillStyle = T[2]; g.textBaseline = "alphabetic"; g.textAlign = "left";
    if (unidade) g.fillText(unidade, W * 0.94 - lu + a * 0.3, y0 + a);
    if (cima) { g.font = `600 ${H * 0.16}px ${FONTE3D}`; g.fillText(cima, W * 0.06, H * 0.22); }
  }, { brilho: tipo === "lcd" ? 0.04 : 0.75, rug: 0.25 });
}
/* tecla: base colorida + ícone */
export function tecla(w, h, cor, rot = "", { x = 0, y = 0, z = 0, alt = 0.0028, corTexto = "#ffffff" } = {}){
  const g = grupo(mesh(new RoundedBoxGeometry(w, h, alt, 3, Math.min(alt * 0.48, 0.0012)), M.plastico(cor)));
  if (rot) { const t = escrito(rot, w * 0.82, h * 0.62, { cor: corTexto, peso: 800 }); t.position.z = alt / 2 + 0.0001; g.add(t); }
  g.position.set(x, y, z); return g;
}

/* ---------- vidraria ---------- */
/* raio do perfil na altura y (interpolação linear) */
export function raioEm(pts, y){
  for (let i = 1; i < pts.length; i++) {
    const [r0, y0] = pts[i - 1], [r1, y1] = pts[i];
    if ((y >= y0 && y <= y1) || (y <= y0 && y >= y1)) return y1 === y0 ? Math.max(r0, r1) : r0 + (r1 - r0) * (y - y0) / (y1 - y0);
  }
  return pts[pts.length - 1][0];
}
/* arredonda as quinas de um perfil */
export function suavizar(pts, raio = 0.004){
  if (pts.length < 3) return pts;
  const s = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = new V2(...pts[i - 1]), b = new V2(...pts[i]), c = new V2(...pts[i + 1]), u = a.clone().sub(b), v = c.clone().sub(b), lu = u.length(), lv = v.length();
    if (lu < 1e-6 || lv < 1e-6) continue;
    if (u.dot(v) / (lu * lv) < -0.995) { s.push(pts[i]); continue; }
    const k = Math.min(raio, lu * 0.45, lv * 0.45), p = b.clone().addScaledVector(u, k / lu), q = b.clone().addScaledVector(v, k / lv);
    for (let t = 0; t <= 5; t++) { const e = t / 5; s.push([(1 - e) ** 2 * p.x + 2 * e * (1 - e) * b.x + e * e * q.x, (1 - e) ** 2 * p.y + 2 * e * (1 - e) * b.y + e * e * q.y]); }
  }
  s.push(pts[pts.length - 1]); return s;
}
/* curva suave que passa por todos os pontos (bulbos, balões, frascos soprados) */
export function curva(pts, n = 6){
  return new THREE.CatmullRomCurve3(pts.map(([r, y]) => new V3(r, y, 0)), false, "centripetal").getPoints((pts.length - 1) * n).map(p => [Math.max(p.x, 0), p.y]);
}
export const espessura = pts => THREE.MathUtils.clamp(Math.max(...pts.map(p => p[0])) * 0.045, 0.0005, 0.0019);
/* parede de vidro com espessura e borda de cima polida, a partir do perfil de fora (de baixo para cima) */
export function parede(pts, grosso = 1){
  const ext = suavizar(pts), e = espessura(pts) * grosso, [rt, yt] = ext[ext.length - 1];
  if (rt < 0.0015) return ext;
  const borda = [[rt + e * 0.35, yt - e * 1.2], [rt + e * 0.6, yt - e * 0.4], [rt + e * 0.2, yt + e * 0.3], [rt - e * 0.6, yt + e * 0.2]];
  const ymin = Math.min(...ext.map(p => p[1])), piso = ext[0][0] < 1e-6 ? ymin + e * 1.3 : ymin;
  const int = ext.slice().reverse().map(([r, y]) => [Math.max(r - e, 0), Math.min(Math.max(y, piso), yt - e)]);
  return [...ext.slice(0, -1), ...borda, ...int];
}
/* opções da peça que está sendo construída: cor e nível do líquido, texto do visor */
export const OP = { atual: {} };
export const leitura = padrao => OP.atual.leitura ? String(OP.atual.leitura).slice(0, 12) : padrao;
/* líquido dentro de um perfil, entre as alturas h0 e h1, com menisco na parede */
export function liquido(pts, h1, cor, h0 = null, enc = null){
  if (OP.atual.cor !== undefined) cor = OP.atual.cor;
  const ext = suavizar(pts), e = espessura(pts) * 1.15, base = h0 === null ? Math.min(...pts.map(p => p[1])) + e * 2 : h0;   // acima do fundo interno do vidro, para as faces não brigarem
  const r = y => Math.max(enc ? raioEm(ext, y) * enc : raioEm(ext, y) - e, 0.0003), N = 40, prof = [[0, base]];
  for (let i = 0; i <= N; i++) { const y = base + (h1 - base) * i / N; prof.push([r(y), y]); }
  const R = r(h1), men = Math.min(0.0016, R * 0.25);
  prof.push([R, h1 + men], [R - men * 0.5, h1 + men * 0.3], [R - men * 1.4, h1], [0, h1]);
  const o = lathe(prof, M.liquido(cor)); o.renderOrder = 1; return o;
}
/* Graduação gravada no vidro, na altura CERTA: o volume é somado a partir do próprio perfil.
   passo, rot e ate em mL · desce = escala de bureta (0 em cima; total = volume abaixo do zero)
   linear = [y do 0, y do último]: régua, para instrumentos que não medem volume */
export function graduacao(pts, { passo, rot, ate, un = "mL", desce = false, total = ate, ang = 1.15, gira = 0, y0: ya = null, linear = null, cor = "#22364f" }){
  const ext = typeof pts === "number" ? null : suavizar(pts), e = ext ? espessura(pts) : 0, ymin = ext ? Math.min(...ext.map(p => p[1])) + e : 0, ymax = ext ? Math.max(...ext.map(p => p[1])) : Infinity;
  let yDe;
  if (linear) yDe = v => linear[0] + (linear[1] - linear[0]) * v / ate;
  else {
    const N = 900, vol = [0], ini = ya ?? ymin, d = (ymax - ini) / N;
    for (let i = 1; i <= N; i++) vol.push(vol[i - 1] + PI * Math.max(raioEm(ext, ini + d * (i - 0.5)) - e, 0) ** 2 * d * 1e6);
    yDe = v => { if (v <= 0) return ini; const i = vol.findIndex(x => x >= v); return i < 0 ? ymax : ini + d * (i - 1 + (v - vol[i - 1]) / (vol[i] - vol[i - 1])); };
  }
  const marcas = [];
  for (let k = 0; k * passo <= ate + 1e-9; k++) { const v = +(k * passo).toFixed(4); if (v === 0 && !desce && !linear) continue; const y = yDe(desce ? total - v : v); if (y < ymax - 1e-5) marcas.push([y, v]); }
  if (!marcas.length) return null;
  const rr = y => ext ? raioEm(ext, y) + 0.00035 : pts + 0.00035, inteiro = (v, p) => Math.abs(v / p - Math.round(v / p)) < 1e-6;
  const ys = marcas.map(m => m[0]), lo = Math.min(...ys), hi = Math.max(...ys), num = marcas.filter(m => inteiro(m[1], rot));
  const dist = num.length > 1 ? Math.min(...num.slice(1).map((m, i) => Math.abs(m[0] - num[i][0]))) : (hi - lo) || 0.01, larg = rr((lo + hi) / 2) * ang;
  const alt = Math.min(dist * 0.62, larg * 0.36, 0.006), y0 = lo - alt, y1 = Math.min(hi + alt * (un ? 2.2 : 1), ymax), H = y1 - y0;
  const k = Math.min(2048 / H, 900 / larg, 26000), cv = tela2d(Math.max(32, larg * k), Math.max(32, H * k)), g = cv.getContext("2d"), W = cv.width, HH = cv.height;
  const a = alt / H * HH, esp = Math.max(1.2, Math.min(a * 0.11, 5)), yc = y => HH - (y - y0) / H * HH;
  g.strokeStyle = g.fillStyle = cor; g.textBaseline = "middle"; g.textAlign = "left"; g.font = `700 ${a}px ${FONTE3D}`;
  marcas.forEach(([y, v]) => {
    const forte = inteiro(v, rot), meio = !forte && inteiro(v, rot / 2);
    g.lineWidth = forte ? esp * 1.25 : esp; g.beginPath(); g.moveTo(W * 0.02, yc(y)); g.lineTo(W * (forte ? 0.46 : meio ? 0.34 : 0.24), yc(y)); g.stroke();
    if (forte) g.fillText(String(v).replace(".", ","), W * 0.52, yc(y));
  });
  if (un) g.fillText(un, W * 0.52, Math.max(a * 0.6, yc(hi) - a * 1.15));
  const nu = 20, nv = ext ? 48 : 1, pos = [], uv = [], nor = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const y = y0 + H * j / nv, t = gira + (i / nu - 0.5) * ang, r = rr(Math.max(y, ymin)); pos.push(r * Math.sin(t), y, r * Math.cos(t)); nor.push(Math.sin(t), 0, Math.cos(t)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = j * (nu + 1) + i, b = p + 1, c = p + nu + 1, d = c + 1; ix.push(p, b, d, p, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
  const o = mesh(geo, std({ map: textura(cv), transparent: true, roughness: 0.6, depthWrite: false, side: THREE.DoubleSide })); o.renderOrder = 4; o.userData.decalque = true; return o;
}
/* recipiente de vidro: parede + (opcional) líquido até a altura liq + (opcional) graduação e bico de verter */
export function frasco(pts, { liq = null, cor = 0x19b3a2, grad = null, grosso = false, bico = 0, seg = 72 } = {}){
  const v = lathe(parede(pts, grosso ? 1.7 : 1), grosso ? M.vidroGrosso() : M.vidro(), seg); v.renderOrder = 3;
  const g = grupo(v), alto = pts[pts.length - 1][1], fundo = Math.min(...pts.map(p => p[1]));
  if (bico) {
    const p = v.geometry.attributes.position, faixa = bico * 2.2;
    for (let i = 0; i < p.count; i++) {
      const f = (p.getY(i) - (alto - faixa)) / faixa; if (f <= 0) continue;
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), d = Math.atan2(z, -x), k = 1 + bico * Math.exp(-((d / 0.24) ** 2)) * Math.min(f, 1) ** 2 / r;
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    v.geometry.computeVertexNormals();
  }
  const n = OP.atual.nivel;
  if (liq !== null && n !== undefined) liq = n <= 0 ? null : fundo + (alto - fundo) * Math.min(n, 0.97);
  if (liq) g.add(liquido(pts, liq, cor));
  if (grad) g.add(graduacao(pts, grad));
  return g;
}

/* Quick Look e GLB não conhecem o efeito de borda do vidro: troca por um vidro comum, um pouco mais visível */
export function paraExportar(obj){
  const novos = new Map();
  obj.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.userData.vidro) return;
    if (!novos.has(o.material)) novos.set(o.material, fis({ color: 0xdcecf2, transparent: true, opacity: Math.min(0.34, o.material.opacity + 0.18), roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
    o.material = novos.get(o.material);
  });
  return obj;
}

/* ---------- luz de estúdio fotográfico ---------- */
const ambientes = new WeakMap();
export function ambienteEstudio(renderer){
  if (ambientes.has(renderer)) return ambientes.get(renderer);
  const c = new THREE.Scene();
  const placa = (w, h, x, y, z, i, cor = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); c.add(m); };
  c.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec3 p; void main(){ float h = normalize(p).y; gl_FragColor = vec4(mix(vec3(0.34, 0.35, 0.37), vec3(0.80, 0.82, 0.85), smoothstep(-0.5, 0.75, h)), 1.0); }" })));
  placa(9, 9, 0, 9, 1, 3.4); placa(4, 9, -9, 4, 3, 4.6); placa(3, 8, 9, 3, 4, 2.4, 0xf4f8ff); placa(7, 3, 0, 5, -10, 2.2);
  placa(1.2, 9, -5.5, 2, 8, 0.02); placa(1.2, 9, 6.4, 2, 7.2, 0.02); placa(1, 8, 9, 2, -5, 0.04);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(c, 0.02).texture; pm.dispose(); ambientes.set(renderer, t); return t;
}
/* sombras: só o que não é transparente faz sombra */
export function sombrear(obj){
  obj.traverse(o => {
    if (!o.isMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || m.visible === false) return;
    const claro = m.transparent && (m.opacity < 0.9 || o.userData.decalque || m.map); o.castShadow = !claro && !m.isMeshBasicMaterial; o.receiveShadow = !claro && !m.isMeshBasicMaterial;
  });
}
