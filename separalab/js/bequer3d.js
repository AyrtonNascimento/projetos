/* SeparaLab 360° · conteúdo 3D realista de recipientes (líquidos em camadas, grãos, gelo, bolhas, vapor,
   suspensão, emulsão) e o béquer 3D que substitui o desenho 2D do visor de sistemas.
   O vidro, as luzes, a sombra e o visor vêm do LABQUIM (vidrariasequipamentos): nada é copiado.
   Tudo em metros. A posição de cada fase vem do mesmo cálculo do desenho 2D (desenho.js), então o 2D e o 3D
   mostram exatamente o que o motor classificou. */
import * as THREE from "three";
import { SUBST } from "./materiais.js?v=20261226s";
import { molecula, infoMol } from "./moleculas3d.js?v=20261226s";

const MOD = new URL("../../vidrariasequipamentos/js/", import.meta.url).href, V = "?v=20261231a";
let libs = null;
export function carregarLab(){
  if (!libs) libs = Promise.all([import(MOD + "visor3d.js" + V), import(MOD + "modelos3d.js" + V), import(MOD + "base3d.js" + V)])
    .then(([v, m, b]) => ({ ...v, ...m, base: b }));
  return libs;
}
export const reduz = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

/* ---------- materiais realistas por substância ---------- */
const cor = c => new THREE.Color(typeof c === "string" && c.startsWith("rgba") ? c.replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]*\)/, "rgb($1,$2,$3)") : c);
export function matLiquido(c, op = .5){ return new THREE.MeshPhysicalMaterial({ color: cor(c), transparent: true, opacity: op, roughness: .04, clearcoat: 1, clearcoatRoughness: .05, depthWrite: false, side: THREE.DoubleSide }); }
function matSolido(id){
  const s = SUBST[id] || {}, c = s.cor || "#999";
  if (id === "ouro") return new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 1, roughness: .16, emissive: 0x6a4500, emissiveIntensity: .55 });
  if (id === "areia") return new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 });   // cor de cada grão vem da instância
  if (["ferro", "aluminio", "ouro", "cobre"].includes(id)) return new THREE.MeshStandardMaterial({ color: cor(c), metalness: .9, roughness: id === "ferro" ? .55 : .3 });
  if (["nacl", "sacarose", "kno3", "cuso4", "naftaleno", "vidro"].includes(id)) return new THREE.MeshPhysicalMaterial({ color: cor(c), roughness: .15, clearcoat: 1, transparent: true, opacity: id === "vidro" ? .5 : .9 });
  if (["feijao", "plastico_pet", "plastico_pp"].includes(id)) return new THREE.MeshPhysicalMaterial({ color: cor(c), roughness: .35, clearcoat: .8 });
  return new THREE.MeshStandardMaterial({ color: cor(c), roughness: .92 });
}
const GEO = {};
function geoDe(id){
  if (GEO[id]) return GEO[id];
  const p = (SUBST[id] || {}).padrao; let g;
  if (id === "feijao") g = new THREE.CapsuleGeometry(.5, .7, 4, 10);
  else if (id === "ouro") { g = new THREE.IcosahedronGeometry(.6, 1); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const f = .75 + .5 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); P.setXYZ(i, P.getX(i) * f, P.getY(i) * f * .6, P.getZ(i) * f); } g.computeVertexNormals(); }   // pepita achatada e irregular
  else if (id === "gelo") g = new THREE.BoxGeometry(1, 1, 1);
  else if (p === "cubos") g = new THREE.BoxGeometry(1, 1, 1);
  else if (p === "pedras") g = new THREE.DodecahedronGeometry(.7, 0);
  else if (p === "lascas") g = new THREE.BoxGeometry(1.4, .18, .8);
  else if (p === "agulhas") g = new THREE.CylinderGeometry(.12, .12, 1.6, 5);
  else if (p === "losangos") g = new THREE.OctahedronGeometry(.7, 0);
  else if (p === "fino") g = new THREE.IcosahedronGeometry(.6, 0);
  else g = new THREE.IcosahedronGeometry(.62, 0);
  return GEO[id] = g;
}
/* tamanho visual de um grão (m): real quando visível, aumentado quando microscópico */
const tamGrao = id => { const d = (SUBST[id] || {}).d; return Math.min(.013, Math.max(.0011, d ? d / 1000 * .9 : .0018)); };

/* grãos (InstancedMesh) dentro de um cilindro: só na superfície (leito) ou no volume (monte) */
export function graos(id, n, R, y0, y1, { volume = false, escala = 1 } = {}){
  const t = tamGrao(id) * escala, m = new THREE.InstancedMesh(geoDe(id), matSolido(id), n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt(rnd()) * (R - t * .7), a = rnd() * Math.PI * 2;
    o.position.set(Math.cos(a) * r, volume ? y0 + rnd() * (y1 - y0) : y1 - rnd() * t * 1.2, Math.sin(a) * r);
    o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); const k = t * (.65 + rnd() * .7); o.scale.set(k, k * (id === "feijao" ? 1 : .7 + rnd() * .5), k);
    o.updateMatrix(); m.setMatrixAt(i, o.matrix);
  }
  if (id === "areia") { const tons = ["#d9c08a", "#c9a56a", "#b98f5a", "#e6d3a8", "#9c8f80", "#8a6a48", "#f0e2c0"].map(x => new THREE.Color(x)); for (let i = 0; i < n; i++) m.setColorAt(i, tons[Math.floor(rnd() * tons.length)]); m.instanceColor.needsUpdate = true; }
  m.castShadow = true; return m;
}
/* leito compacto (cilindro com textura granulada) */
function leito(base, id, R, y0, h){
  const s = SUBST[id] || {}, c = cor(s.cor || "#999");
  const tons = [c.clone().multiplyScalar(.7), c.clone().multiplyScalar(1.15), c.clone().multiplyScalar(.85)].map(x => "#" + x.getHexString());
  const tex = base.texGranulado("#" + c.getHexString(), tons, 3, 2600);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, h, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: .95, metalness: ["ferro", "ouro"].includes(id) ? .6 : 0 }));
  m.position.y = y0 + h / 2; return m;
}

/* ---------- efeitos animados ---------- */
function bolhas(R, y0, y1, n = 40){
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .55, roughness: 0, clearcoat: 1, depthWrite: false }), n);
  const d = [...Array(n)].map(() => ({ a: rnd() * 6.3, r: rnd() * R * .85, f: rnd(), s: .0008 + rnd() * .0016 }));
  const o = new THREE.Object3D();
  m.userData.anim = t => { d.forEach((b, i) => { const f = (b.f + t * (.35 + b.s * 200)) % 1; o.position.set(Math.cos(b.a) * b.r, y0 + f * (y1 - y0), Math.sin(b.a) * b.r); o.scale.setScalar(b.s * (.6 + f)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; };
  m.userData.anim(0); return m;
}
let texFumo = null;
function fumaca(){ if (texFumo) return texFumo; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return texFumo = new THREE.CanvasTexture(c); }
export function vapor(R, y0, altura = .09, n = 26, forca = 1){
  const g = new THREE.Group(), d = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fumaca(), transparent: true, opacity: .5, depthWrite: false })); g.add(s); d.push({ s, a: rnd() * 6.3, r: rnd() * R * .7, f: rnd() }); }
  g.userData.anim = t => d.forEach(b => { const f = (b.f + t * .18 * forca) % 1; b.s.position.set(Math.cos(b.a + f) * b.r * (1 + f), y0 + f * altura, Math.sin(b.a + f) * b.r); b.s.scale.setScalar(.012 + f * .035); b.s.material.opacity = .55 * forca * Math.sin(f * Math.PI); });
  g.userData.anim(0); return g;
}
function nuvem(id, R, y0, y1, n, desce = true){
  const t = Math.max(.0006, tamGrao(id) * .5), m = new THREE.InstancedMesh(geoDe(id), matSolido(id), n), o = new THREE.Object3D();
  const d = [...Array(n)].map(() => ({ a: rnd() * 6.3, r: Math.sqrt(rnd()) * R * .95, f: rnd(), w: rnd() }));
  m.userData.anim = tt => { d.forEach((b, i) => { const f = desce ? (b.f + tt * .012 * (1 + b.w)) % 1 : b.f; o.position.set(Math.cos(b.a + tt * .1 * b.w) * b.r, y1 - f * (y1 - y0), Math.sin(b.a + tt * .1 * b.w) * b.r); o.rotation.set(b.a, tt * b.w, 0); o.scale.setScalar(t); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; };
  m.userData.anim(0); return m;
}
function gotas(c, R, y0, y1, n = 40){
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshPhysicalMaterial({ color: cor(c), roughness: .05, clearcoat: 1, transparent: true, opacity: .9 }), n), o = new THREE.Object3D();
  const d = [...Array(n)].map(() => ({ a: rnd() * 6.3, r: Math.sqrt(rnd()) * R * .9, f: rnd(), s: .0012 + rnd() * .003 }));
  m.userData.anim = t => { d.forEach((b, i) => { const f = (b.f + t * .03) % 1; o.position.set(Math.cos(b.a) * b.r, y0 + f * (y1 - y0), Math.sin(b.a) * b.r); o.scale.setScalar(b.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; };
  m.userData.anim(0); return m;
}
function cuboGelo(base, l){
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, l * .9, l, 2, 2, 2), new THREE.MeshPhysicalMaterial({ color: 0xe8f6ff, transparent: true, opacity: .62, roughness: .12, clearcoat: 1, depthWrite: false }));
  const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = .92 + .08 * Math.cos(p.getX(i) * 90) ; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } m.geometry.computeVertexNormals();
  return m;
}

/* ---------- moléculas de uma região ---------- */
function unidadesDe(f){
  const ids = Object.keys(f.subs), tot = ids.reduce((s, id) => s + (f.subs[id] / ((SUBST[id] || {}).M || 60)), 0) || 1;
  return ids.map(id => ({ id, p: Math.max(.12, (f.subs[id] / ((SUBST[id] || {}).M || 60)) / tot) }));
}
function moleculas(f, R, y0, y1){
  const g = new THREE.Group(), est = f.estado, un = unidadesDe(f), sm = un.reduce((s, u) => s + u.p, 0);
  const h = Math.max(.004, y1 - y0), vol = Math.PI * R * R * h;
  const n = est === "g" ? 10 : Math.max(4, Math.min(est === "s" ? 46 : 34, Math.round(vol / 2.6e-6)));
  const lista = []; un.forEach(u => { const k = Math.max(1, Math.round(n * u.p / sm)); for (let i = 0; i < k; i++) lista.push(u.id); });
  lista.sort(() => rnd() - .5);
  const passo = Math.cbrt(vol / lista.length);
  lista.forEach((id, i) => {
    const mo = molecula(id); let x, y, z;
    if (est === "s") { const nl = Math.max(1, Math.floor(2 * R / passo)), k = i % (nl * nl), c = Math.floor(i / (nl * nl)); x = -R + passo * (.5 + k % nl); z = -R + passo * (.5 + Math.floor(k / nl)); y = y0 + passo * (.5 + c); if (Math.hypot(x, z) > R * .92) { const a = rnd() * 6.3, r = rnd() * R * .8; x = Math.cos(a) * r; z = Math.sin(a) * r; } y = Math.min(y, y1 - .003); }
    else { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * R * .85; x = Math.cos(a) * r; z = Math.sin(a) * r; y = y0 + .003 + rnd() * Math.max(.001, h - .006); }
    mo.position.set(x, y, z); mo.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
    const b0 = mo.position.clone(), v = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(est === "g" ? .03 : .004), w = rnd();
    mo.userData.anim = t => {
      if (est === "s") { mo.position.set(b0.x + Math.sin(t * 22 + i) * .0003, b0.y + Math.cos(t * 19 + i) * .0003, b0.z); return; }
      if (est === "l") { mo.position.set(b0.x + Math.sin(t * .9 + i) * passo * .35, b0.y + Math.sin(t * .7 + i * 1.7) * Math.min(passo * .3, h * .3), b0.z + Math.cos(t * .8 + i * 1.3) * passo * .35); mo.rotation.y = t * (.6 + w); mo.rotation.x = t * .4 * w; return; }
      const p = b0.clone().addScaledVector(v, t); const vai = (q, lo, hi) => { const L = hi - lo, m = ((q - lo) % (2 * L) + 2 * L) % (2 * L); return lo + (m > L ? 2 * L - m : m); };
      mo.position.set(vai(p.x, -R * .8, R * .8), vai(p.y, y0 + .004, y1 - .004), vai(p.z, -R * .8, R * .8)); mo.rotation.set(t * 2 * w, t * 3, 0);
    };
    g.add(mo);
  });
  return g;
}

/* ---------- conteúdo de um recipiente cilíndrico a partir das regiões do desenho 2D ----------
   regs: regiões de desenho.js; L: geometria 2D; R, yb, Hin: raio interno, fundo e altura útil (m). */
export function conteudo(base, regs, L, { R, yb, Hin, corFase, T = null, modo = "real", ferve = false }){
  const g = new THREE.Group(), anims = [], porFase = new Map();
  const Y = px => yb + (L.base - px) / L.bh * Hin;
  const add = (o, i) => { g.add(o); if (o.userData.anim) anims.push(o.userData.anim); o.traverse(x => { if (x.userData.anim && x !== o) anims.push(x.userData.anim); }); if (i >= 0) { if (!porFase.has(i)) porFase.set(i, []); porFase.get(i).push(o); o.traverse(x => x.userData.fase = i); } return o; };
  let topo = yb, topoFerve = 0;
  const princ = f => { const ids = Object.keys(f.subs); return ids.find(id => SUBST[id].tipo === "solvente") || ids.find(id => SUBST[id].tipo !== "soluto") || ids[0]; };
  for (const r of regs) {
    const f = r.f, i = r.i ?? -1;
    if (r.tipo === "mistura-solida") {
      const y0 = Y(r.y + r.h), y1 = Y(r.y);
      r.fases.forEach(ff => { const id = princ(ff), k = Math.max(60, Math.min(420, Math.round(.0015 / tamGrao(id)) * 18)); const o = modo === "mol" ? moleculas(ff, R * .95, y0, y1) : graos(id, k, R * .97, y0, y1, { volume: true }); add(o, ff.__i); });
      topo = Math.max(topo, y1); continue;
    }
    if (!f) continue;
    const y0 = Y(r.y + r.h), y1 = Y(r.y), h = Math.max(.002, y1 - y0), id = princ(f);
    if (modo === "mol" && !r.disperso) { add(moleculas(f, R * (r.w / L.bw), y0, y1), i); if (f.estado !== "g") { const c = new THREE.Mesh(new THREE.CylinderGeometry(R * .99, R * .99, h, 40, 1, true), matLiquido(corFase(f), .1)); c.position.y = y0 + h / 2; add(c, i); } continue; }
    if (f.estado === "l" && !r.disperso) {
      const temDisp = regs.some(q => q.disperso && q.sobre === r && q.f.micro);
      const op = temDisp ? .96 : SUBST[id].tipo === "solvente" && /agua|etanol|acetona|hexano|plasma/.test(id) && !Object.keys(f.subs).some(s => SUBST[s].corSolucao) ? .34 : .72;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(R * .995, R * .995, h, 56), matLiquido(corFase(f), op)); c.position.y = y0 + h / 2; c.renderOrder = 2; add(c, i);
      const top = new THREE.Mesh(new THREE.CircleGeometry(R * .995, 56), new THREE.MeshPhysicalMaterial({ color: cor(corFase(f)).multiplyScalar(1.12), transparent: true, opacity: Math.min(1, op + .15), roughness: 0, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }));
      top.rotation.x = -Math.PI / 2; top.position.y = y1; top.userData.anim = t => { top.rotation.y = Math.sin(t * .8) * .02; top.position.y = y1 + Math.sin(t * 2.2) * .00015; }; add(top, i);
      if (r.emulsao) add(gotas(SUBST.oleo.cor, R * .95, y0, y1, 50), i);
      if (r.susp) r.susp.forEach(s => { const sid = Object.keys(s.subs)[0]; add(nuvem(sid, R * .95, y0, y1, Math.round(220 * (s.suspenso || .5)) + 20), s.__i ?? -1); });
      const te = SUBST[id].te; if (ferve || (T !== null && te != null && T >= te - .5)) { add(bolhas(R * .95, y0, y1, 46), i); topoFerve = Math.max(topoFerve, y1); }
      topo = Math.max(topo, y1); continue;
    }
    if (r.disperso) { const sid = Object.keys(f.subs)[0]; if (!f.micro) add(nuvem(sid, R * .95, y0, y1, 160, false), i); continue; }
    if (f.estado === "s" && r.cubos) {   // gelo boiando
      const n = Math.max(2, Math.min(6, Math.round(r.w / L.bw * 6))), l = Math.min(.02, Math.max(.01, h * .9));
      for (let k = 0; k < n; k++) { const c = cuboGelo(base, l), a = k / n * 6.3 + .4, rr = R * .5 * (k % 2 ? .4 : 1); c.position.set(Math.cos(a) * rr, (y0 + y1) / 2, Math.sin(a) * rr); c.rotation.set(.1 * k, a, .05); const yy = c.position.y; c.userData.anim = t => { c.position.y = yy + Math.sin(t * 1.4 + k) * .0008; c.rotation.y = a + Math.sin(t * .3 + k) * .1; }; add(c, i); }
      continue;
    }
    if (f.estado === "s") {
      const boia = r.w < L.bw * .95;
      if (boia) { add(graos(id, 90, R * .9, y0, y1, { volume: true }), i); continue; }
      const n = Math.min(500, Math.max(40, Math.round(Math.PI * R * R / (tamGrao(id) ** 2) * .35)));
      if (tamGrao(id) < .004) add(leito(base, id, R * .995, y0, h), i);
      add(graos(id, n, R * .985, y0, tamGrao(id) < .004 ? y1 : y0 + Math.max(h, tamGrao(id)), { volume: tamGrao(id) >= .004 }), i);
      topo = Math.max(topo, y1); continue;
    }
    if (f.estado === "g") {
      const vap = Object.keys(f.subs).some(s => SUBST[s].tipo === "solvente");
      if (vap) add(vapor(R * .9, Math.max(topo, y0), (y1 - Math.max(topo, y0)) + .05, 28, 1), i);
      else { const c = new THREE.Mesh(new THREE.CylinderGeometry(R * .99, R * .99, h, 40, 1, true), matLiquido(corFase(f), .07)); c.position.y = y0 + h / 2; add(c, i); }
    }
  }
  if (topoFerve && modo !== "mol" && !regs.some(r => r.f && r.f.estado === "g")) { const v = vapor(R * .85, topoFerve, .07, 24, .8); g.add(v); anims.push(v.userData.anim); }
  return { g, anims, porFase };
}

/* ---------- béquer 3D de bancada (o visor de sistemas) ---------- */
export async function bequer3D(el, { altura = 300, corFase, aoEscolher }){
  const lab = await carregarLab(); if (!lab.suporta3D()) return null;
  el.innerHTML = `<div class="b3d-palco" style="height:${altura}px"><div class="b3d-hud" aria-hidden="true"></div><div class="b3d-tags"></div></div>`;
  const palco = el.firstElementChild, hud = palco.querySelector(".b3d-hud"), tags = palco.querySelector(".b3d-tags");
  const visor = new lab.Visor(palco, { autoGirar: false, foto: true });
  const { base } = lab, ESC = 1.42;
  const mesa = new THREE.Group(), bq = lab.peca("bequer", { nivel: 0 }); bq.scale.setScalar(ESC);
  // termômetro de vidro com coluna de álcool vermelha
  const termo = new THREE.Group(), tubo = new THREE.Mesh(new THREE.CylinderGeometry(.0028, .0028, .17, 16), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .25, roughness: 0, clearcoat: 1, depthWrite: false }));
  tubo.position.y = .085; const bulbo = new THREE.Mesh(new THREE.SphereGeometry(.0034, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0xd2202a, roughness: .1, clearcoat: 1 }));
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.0011, .0011, 1, 8), new THREE.MeshBasicMaterial({ color: 0xd2202a })); termo.add(tubo, bulbo, col);
  termo.position.set(.03, .006, -.012); termo.rotation.z = -.2;
  // chapa aquecedora (aquecer) e banho de gelo (resfriar)
  const chapa = new THREE.Group(); const corpo = base.caixa(.17, .03, .17, base.M.plastico(0xeef1f3), 0, .015, 0, .006); const topoC = base.cil(.075, .075, .004, new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .4, emissive: 0xff3b10, emissiveIntensity: 0 }), .03);
  const botao = base.cil(.008, .008, .006, base.M.plastico(0x2b2e33), .012, 20, .06, .086); botao.rotation.x = Math.PI / 2; chapa.add(corpo, topoC, botao);
  const banho = new THREE.Group(); banho.add(lab.base.lathe([[0, 0], [.085, 0], [.088, .004], [.088, .055]], base.M.vidro(), 64));
  for (let k = 0; k < 9; k++) { const c = cuboGelo(base, .017), a = k / 9 * 6.3; c.position.set(Math.cos(a) * .07, .012 + (k % 2) * .012, Math.sin(a) * .07); c.rotation.set(k, a, k * .3); banho.add(c); }
  const aguaB = new THREE.Mesh(new THREE.CylinderGeometry(.086, .086, .03, 48), matLiquido("#bfe3f7", .3)); aguaB.position.y = .017; banho.add(aguaB);
  mesa.add(chapa, banho, bq, termo);
  const R = .0315 * ESC, Hin = .084 * ESC;
  let cont = null, R_ = null, L_ = null, regs_ = [], ctx_ = {}, modo = "real", dest = null, hora = 0, ultimo = performance.now();
  const gelado = () => ctx_.tend < 0 && (ctx_.T ?? 25) <= 25;
  const ybase = () => (gelado() ? .004 : .034);
  function posicionar(){
    const y = ybase(); chapa.visible = !gelado(); banho.visible = gelado(); bq.position.y = y; termo.position.y = y + .006;
    if (cont) cont.g.position.y = y;
    const T = ctx_.T ?? 25, f = Math.max(.02, Math.min(1, (T + 30) / 150)); col.scale.y = .15 * f; col.position.y = .004 + .075 * f;
    topoC.material.emissiveIntensity = ctx_.tend > 0 ? Math.min(1.4, .25 + Math.max(0, T - 20) / 90) : 0;
  }
  mesa.userData.tamanho = { x: .2, y: .2, z: .2, max: .2 };
  visor.mostrar("sl-bequer", mesa);
  mesa.userData.tamanho = { x: .17, y: .19, z: .17, max: .19 }; visor.enquadrar();
  function hudTxt(){
    const T = ctx_.T, t = ctx_.tend;
    if (T == null) { hud.innerHTML = ""; return; }
    const sit = t > 0 ? `<span class="b3d-sobe">▲ aquecendo</span>` : t < 0 ? `<span class="b3d-desce">▼ resfriando</span>` : `<span class="b3d-igual">● temperatura constante</span>`;
    hud.innerHTML = `<b>🌡️ ${String(Math.round(T * 10) / 10).replace(".", ",")} °C</b> ${sit}${ctx_.ferve ? ` <span class="b3d-ferve">fervendo</span>` : ""}`;
  }
  function montar(){
    if (cont) { mesa.remove(cont.g); cont.g.traverse(o => { if (o.geometry && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose?.(); }); }
    cont = null; if (!R_) { posicionar(); return; }
    R_.fases.forEach((f, i) => f.__i = i);
    regs_.forEach(r => { if (r.susp) r.susp.forEach(s => s.__i = R_.fases.indexOf(s)); });
    const temLiq = R_.fases.some(f => f.estado === "l");
    ctx_.ferve = ctx_.forcaFerver || ctx_.T != null && temLiq && R_.fases.some(f => f.estado === "l" && (() => { const id = Object.keys(f.subs).find(id => SUBST[id].tipo === "solvente"); return id && SUBST[id].te != null && ctx_.T >= SUBST[id].te - .5; })());
    cont = conteudo(base, regs_, L_, { R, yb: .004 * ESC, Hin, corFase, T: ctx_.T, modo, ferve: !!ctx_.forcaFerver });
    mesa.add(cont.g); posicionar(); aplicarDestaque(); hudTxt();
  }
  function aplicarDestaque(){
    if (!cont) return;
    if (modo === "mol") { cont.g.children.forEach(o => { o.visible = dest === null || o.userData.fase === dest; }); return; }
    cont.g.traverse(o => { if (!o.material) return; const m = o.material; if (m.userData.b0 === undefined) { m.userData.b0 = m.opacity ?? 1; m.userData.t0 = m.transparent; }
      const fi = o.userData.fase, apaga = dest !== null && fi !== dest; m.transparent = apaga || m.userData.t0; m.opacity = m.userData.b0 * (apaga ? .12 : 1); m.depthWrite = !m.transparent;
      if (m.emissive) m.emissive.set(dest !== null && fi === dest ? 0x3a2600 : 0x000000); m.needsUpdate = true; });
  }
  // rótulos numerados das fases, presos ao lado do béquer que está de frente para a câmera
  function rotular(){
    if (!cont || !R_) { tags.innerHTML = ""; return; }
    const cam = visor.camera, dir = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize(), w = palco.clientWidth, h = palco.clientHeight;
    const ys = new Map(); cont.porFase.forEach((objs, i) => { const b = new THREE.Box3(); objs.forEach(o => b.expandByObject(o)); if (!b.isEmpty()) ys.set(i, (b.min.y + b.max.y) / 2); });
    if (tags.childElementCount !== ys.size) tags.innerHTML = [...ys.keys()].map(i => `<button type="button" class="b3d-tag" data-i="${i}" aria-label="Fase ${i + 1}">${i + 1}</button>`).join("");
    const usados = [];
    tags.querySelectorAll(".b3d-tag").forEach(b => { const i = +b.dataset.i, p = dir.clone().multiplyScalar(R + .012).setY(ys.get(i)).project(cam); let y = (1 - p.y) / 2 * h; while (usados.some(u => Math.abs(u - y) < 24)) y += 24; usados.push(y); b.style.transform = `translate(${(p.x + 1) / 2 * w}px,${y}px)`; b.classList.toggle("ativo", dest === i); });
  }
  tags.addEventListener("click", e => { const b = e.target.closest(".b3d-tag"); if (b && aoEscolher) aoEscolher(+b.dataset.i); });
  // toque numa fase (raycast)
  let p0 = null; const cv = visor.renderer.domElement;
  cv.addEventListener("pointerdown", e => p0 = [e.clientX, e.clientY]);
  cv.addEventListener("pointerup", e => { if (!p0 || Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 6 || !cont) return; const b = cv.getBoundingClientRect(), rc = new THREE.Raycaster();
    rc.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1), visor.camera);
    const hit = rc.intersectObject(cont.g, true).find(x => x.object.userData.fase >= 0); if (hit && aoEscolher) aoEscolher(hit.object.userData.fase); });
  const quadro0 = visor.quadro;
  visor.quadro = () => { const agora = performance.now(); if (!reduz()) hora += (agora - ultimo) / 1000; ultimo = agora; if (cont) cont.anims.forEach(f => f(hora)); rotular(); quadro0(); };
  visor.renderer.setAnimationLoop(visor.quadro);
  const io = new IntersectionObserver(([en]) => visor.renderer.setAnimationLoop(en.isIntersecting ? visor.quadro : null)); io.observe(palco);
  return {
    visor, canvas: cv, hud,
    atualizar(R, regs, L, ctx = {}){ R_ = R; regs_ = regs; L_ = L; ctx_ = { tend: 0, ...ctx }; montar(); },
    destacar(i){ dest = i; aplicarDestaque(); },
    modo(m){ modo = m; montar(); },
    cena(){ return mesa; },
    parar(){ io.disconnect(); visor.destruir(); }
  };
}

/* ---------- foto e gravação de qualquer cena 3D (com legenda gravada na imagem) ---------- */
/* foto e vídeo do 3D: só administrador (decisão de 26/12/2026) */
export const ehAdmin = () => !!(window.GEPTEC_AUTH && window.GEPTEC_AUTH.usuario && window.GEPTEC_AUTH.usuario.admin);
export function gravador(cv, legenda = () => "", nome = "separalab"){
  const comp = document.createElement("canvas"), g = comp.getContext("2d");
  const pintar = () => { comp.width = cv.width; comp.height = cv.height; g.drawImage(cv, 0, 0); const s = Math.max(14, cv.width / 42);
    const L0 = legenda(), txt = typeof L0 === "string" ? L0 : L0.titulo, extra = typeof L0 === "string" ? "" : (L0.texto || "");
    /* explicação do passo em várias linhas, acima da faixa do título */
    const s2 = s * .8, linhas = []; if (extra) { g.font = `500 ${s2}px system-ui, sans-serif`; let l = ""; for (const w of extra.split(" ")) { const t = l ? l + " " + w : w; if (g.measureText(t).width > comp.width - s * 1.4 && l) { linhas.push(l); l = w; } else l = t; } if (l) linhas.push(l); }
    const hx = linhas.length ? linhas.length * s2 * 1.3 + s * .6 : 0;
    g.font = `600 ${s}px system-ui, sans-serif`; g.fillStyle = "rgba(10,20,30,.72)"; g.fillRect(0, comp.height - s * 2.2 - hx, comp.width, s * 2.2 + hx);
    g.fillStyle = "#fff"; g.fillText(txt, s * .6, comp.height - s * .75);
    if (linhas.length) { g.font = `500 ${s2}px system-ui, sans-serif`; g.fillStyle = "#e6f0f6"; linhas.forEach((l, i) => g.fillText(l, s * .7, comp.height - s * 2.2 - hx + s * .3 + s2 * (1.05 + i * 1.3))); } g.font = `700 ${s * .8}px system-ui`; g.fillStyle = "rgba(10,20,30,.6)"; g.fillText("SeparaLab 360° · GEPTEC", s * .6, s * 1.2); };
  const baixar = (blob, ext) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${nome}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  let rec = null, raf = 0, partes = [];
  return {
    foto(){ pintar(); comp.toBlob(b => b && baixar(b, "png"), "image/png"); },
    gravando: () => !!rec,
    podeGravar: () => typeof MediaRecorder !== "undefined" && !!comp.captureStream,
    gravar(){
      if (rec) { rec.stop(); return false; }
      pintar(); const tipo = ["video/mp4", "video/webm;codecs=vp9", "video/webm"].find(t => MediaRecorder.isTypeSupported(t)) || "";
      rec = new MediaRecorder(comp.captureStream(30), tipo ? { mimeType: tipo, videoBitsPerSecond: 4e6 } : {}); partes = [];
      rec.ondataavailable = e => e.data.size && partes.push(e.data);
      rec.onstop = () => { cancelAnimationFrame(raf); baixar(new Blob(partes, { type: rec.mimeType }), rec.mimeType.includes("mp4") ? "mp4" : "webm"); rec = null; };
      const loop = () => { pintar(); raf = requestAnimationFrame(loop); }; loop(); rec.start(500); return true;
    }
  };
}
