/* SeparaLab 360° · cenas 3D dos cartões de Substâncias puras e misturas e de Fases e Componentes.
   Cada cena é pequena e animada: moléculas em bola e vareta (cores CPK, geometria aproximada), copos com
   as fases reais e setas de matéria e energia. Usa o mesmo renderizador das miniaturas da Matéria e abre
   em tamanho grande com RA e RV. Modelos de partículas fora de escala. */
import * as THREE from "three";
import { malha, agua, copo, cuboGelo, fumaca, bolhas, std, fis, V, ciclo, entre } from "./materia3d.js?v=20261225w";
import { ELEM, ligados } from "./moleculas3d.js?v=20261225w";

const PI = Math.PI, rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

/* ---------- moléculas ---------- */
const MOLS = {
  H2: [["H", -.37, 0, 0], ["H", .37, 0, 0]], O2: [["O", -.6, 0, 0], ["O", .6, 0, 0]], N2: [["N", -.55, 0, 0], ["N", .55, 0, 0]],
  O3: [["O", -1.09, -.33, 0], ["O", 0, .33, 0], ["O", 1.09, -.33, 0]], He: [["He", 0, 0, 0]], Fe: [["Fe", 0, 0, 0]],
  H2O: [["O", 0, 0, 0], ["H", -.76, -.59, 0], ["H", .76, -.59, 0]], CO2: [["O", -1.16, 0, 0], ["C", 0, 0, 0], ["O", 1.16, 0, 0]],
  CH4: [["C", 0, 0, 0], ["H", .63, .63, .63], ["H", -.63, -.63, .63], ["H", -.63, .63, -.63], ["H", .63, -.63, -.63]],
  H2O2: [["O", -.72, 0, 0], ["O", .72, 0, 0], ["H", -.98, .9, .3], ["H", .98, .9, -.3]],
  NaCl: [["Na", -1.4, 0, 0], ["Cl", 1.4, 0, 0]], Na: [["Na", 0, 0, 0]], Cl: [["Cl", 0, 0, 0]],
  C2H6O: [["C", -.75, 0, 0], ["C", .75, 0, 0], ["O", 1.2, 1.3, 0], ["H", 2.1, 1.35, 0], ["H", -1.15, 1, .2], ["H", -1.15, -.5, .85], ["H", -1.15, -.5, -.85], ["H", 1.15, -.5, .85], ["H", 1.15, -.5, -.85]]
};
const COR_EXTRA = { He: [0xf2c94c, .5] }, geoA = new THREE.SphereGeometry(1, 20, 14), geoB = new THREE.CylinderGeometry(1, 1, 1, 10);
const matCache = {}, matA = c => matCache[c] || (matCache[c] = fis({ color: c, roughness: .3, clearcoat: .6 }));
function mol(id, s = .009){
  const g = new THREE.Group(), at = MOLS[id], ions = id === "NaCl" || id === "Na" || id === "Cl";
  at.forEach(([e, x, y, z]) => { const [c, r] = ELEM[e] || COR_EXTRA[e] || [0x888888, .5]; const m = new THREE.Mesh(geoA, matA(c)); m.scale.setScalar(r * s * (ions ? 1.3 : 1)); m.position.set(x * s, y * s, z * s); g.add(m); });
  if (!ions) for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) { const a = V(at[i][1], at[i][2], at[i][3]), b = V(at[j][1], at[j][2], at[j][3]), d = a.distanceTo(b); if (!ligados(at[i][0], at[j][0], d)) continue;
    const l = new THREE.Mesh(geoB, matA(0xb8bec6)); l.scale.set(.13 * s, d * s, .13 * s); l.position.copy(a).add(b).multiplyScalar(s / 2); l.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); g.add(l); }
  return g;
}
/* caixa de vidro com moléculas em movimento: lista [[id, n]], lado a, modo "gas" ou "liq" */
function caixaMols(lista, a = .1, modo = "gas", s = .007){
  const g = new THREE.Group(), m = fis({ color: 0xdff3ff, transparent: true, opacity: .1, roughness: .02, side: THREE.DoubleSide, depthWrite: false });
  g.add(malha(new THREE.BoxGeometry(a, a, a), m, 0, a / 2, 0)); const ar = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(a, a, a)), new THREE.LineBasicMaterial({ color: 0x9bb7c9 })); ar.position.y = a / 2; g.add(ar);
  const P = []; lista.forEach(([id, n]) => { for (let i = 0; i < n; i++) { const o = mol(id, s); o.position.set((rnd() - .5) * a * .8, a * (.1 + rnd() * .8), (rnd() - .5) * a * .8); o.rotation.set(rnd() * 6, rnd() * 6, 0); g.add(o); P.push({ o, v: V(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), w: V(rnd(), rnd(), rnd()) }); } });
  const lim = a * .42, teto = modo === "liq" ? a * .62 : a * .92;
  g.userData.mover = dt => P.forEach(p => { p.o.position.addScaledVector(p.v, dt * a * (modo === "gas" ? .9 : .25)); ["x", "z"].forEach(k => { if (Math.abs(p.o.position[k]) > lim) { p.v[k] *= -1; p.o.position[k] = Math.sign(p.o.position[k]) * lim; } });
    if (p.o.position.y < a * .08 || p.o.position.y > teto) { p.v.y *= -1; p.o.position.y = Math.min(teto, Math.max(a * .08, p.o.position.y)); } p.o.rotation.x += p.w.x * dt * 2; p.o.rotation.y += p.w.y * dt * 2; });
  if (modo === "liq") g.add(malha(new THREE.BoxGeometry(a * .98, a * .66, a * .98), fis({ color: 0x8fd3f0, transparent: true, opacity: .18, depthWrite: false }), 0, a * .33, 0));
  return g;
}
/* retículo cúbico (metais e NaCl) */
function reticulo(ids, n = 3, d = .022, s = .009){ const g = new THREE.Group(); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) { const o = mol(ids[(i + j + k) % ids.length], s); o.position.set((i - (n - 1) / 2) * d, j * d + d * .6, (k - (n - 1) / 2) * d); g.add(o); } return g; }

/* ---------- copos com camadas ---------- */
const COR = { agua: [0x7fc8f0, .45], sal: [0x9fd6f5, .5], oleo: [0xe7b829, .72], areia: [0xd6b27a, 1], mel: [0xb8640f, .85], deterg: [0x2f9a5a, .7], alcool: [0xd84a4a, .45], acucar: [0x9fd6f5, .5], barro: [0xa07850, .8], ar: [0xffffff, .05] };
function copoC(L, camadas, R = .035, H = .11){ // camadas de baixo para cima: [tipo, altura]
  const g = copo(R, H); let y = .003; const ms = [];
  camadas.forEach(([tp, h]) => { const [c, o] = COR[tp], m = tp === "areia" ? std({ map: L.base.texGranulado("#d6b27a", ["#c49a5e", "#e8cfa0", "#a8834e"]), roughness: .95 }) : fis({ color: c, transparent: o < 1, opacity: o, roughness: .05, clearcoat: .6, depthWrite: o >= .9 });
    const me = malha(new THREE.CylinderGeometry(R * .93, R * .9, h, 48), m, 0, y + h / 2, 0); me.userData.tipo = tp; g.add(me); ms.push(me); y += h; });
  g.userData.camadas = ms; g.userData.topo = y; return g;
}
const brilhar = (ms, k) => ms.forEach((m, i) => { if (!m.material.emissive) return; const on = Math.floor(k * ms.length) === i; m.material.emissive.set(on ? 0xffffff : 0x000000); m.material.emissiveIntensity = on ? .35 : 0; });
function placa(txt, w = .07, h = .028, cor = "#0b2e4a"){ // etiqueta 3D que sempre olha para a câmera
  const c = document.createElement("canvas"); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext("2d");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); sp.scale.set(w, h, 1); sp.renderOrder = 9;
  sp.userData.escrever = s => { x.clearRect(0, 0, c.width, c.height); x.fillStyle = "rgba(255,255,255,.92)"; x.beginPath(); x.roundRect(0, 0, c.width, c.height, 28); x.fill(); x.fillStyle = cor; let fs = Math.round(c.height * .52); x.font = `800 ${fs}px system-ui`; while (fs > 10 && x.measureText(s).width > c.width * .92){ fs -= 2; x.font = `800 ${fs}px system-ui`; } x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(s, c.width / 2, c.height / 2 + 2); t.needsUpdate = true; };
  sp.userData.escrever(txt); return sp;
}
function seta(cor = 0xff7a1a, l = .04){ const g = new THREE.Group(), m = std({ color: cor, emissive: cor, emissiveIntensity: .5 }); g.add(malha(new THREE.CylinderGeometry(.003, .003, l, 12), m, 0, l / 2, 0), malha(new THREE.ConeGeometry(.008, .016, 16), m, 0, l + .008, 0)); return g; }
const flutuar = (o, t, y0, a = .002, f = 1.4) => { o.position.y = y0 + Math.sin(t * f) * a; };
const chapa = L => { const g = new THREE.Group(); g.add(malha(new THREE.BoxGeometry(.13, .02, .13), std({ color: 0xe6e9ec, roughness: .4 }), 0, .01, 0)); const disco = malha(new THREE.CylinderGeometry(.05, .05, .004, 40), std({ color: 0x3a3a3a, emissive: 0xff4a1a, emissiveIntensity: .6 }), 0, .022, 0); g.add(disco); return g; };

/* ---------- Substâncias puras e misturas ---------- */
export const CENAS_SUB = {
  "Substância pura": L => { const g = new THREE.Group(), cp = copoC(L, [["agua", .07]]); cp.position.x = -.07; const cx = caixaMols([["H2O", 14]], .1, "liq"); cx.position.x = .07; const e = placa("só H₂O", .06, .022); e.position.set(.07, .125, 0); g.add(cp, cx, e);
    return { g, tick: (t => { let t0 = 0; return tt => { cx.userData.mover(Math.min(.05, tt - t0)); t0 = tt; }; })() }; },
  "Substância simples": L => { const g = new THREE.Group(), cx = caixaMols([["O2", 9]], .09); cx.position.x = -.1; const fe = reticulo(["Fe"], 3, .02, .012); fe.position.x = .01; const cx2 = caixaMols([["O3", 7]], .09); cx2.position.x = .12;
    const p = [placa("O₂", .04, .02), placa("Fe", .04, .02), placa("O₃", .04, .02)]; p[0].position.set(-.1, .115, 0); p[1].position.set(.01, .1, 0); p[2].position.set(.12, .115, 0); g.add(cx, fe, cx2, ...p); let t0 = 0;
    return { g, tick: t => { const dt = Math.min(.05, t - t0); t0 = t; cx.userData.mover(dt); cx2.userData.mover(dt); fe.rotation.y = t * .4; } }; },
  "Substância composta": () => { const g = new THREE.Group(), ids = ["H2O", "CO2", "CH4", "NaCl"], nomes = ["H₂O", "CO₂", "CH₄", "NaCl"], ms = ids.map((id, i) => { const m = id === "NaCl" ? reticulo(["Na", "Cl"], 3, .02, .006) : mol(id, .022); m.position.set((i - 1.5) * .085, id === "NaCl" ? .005 : .05, 0); g.add(m);
      const p = placa(nomes[i], .045, .02); p.position.set((i - 1.5) * .085, .1, 0); g.add(p); const b = malha(new THREE.CylinderGeometry(.03, .032, .006, 40), std({ color: 0xdfe5ea, roughness: .5 }), (i - 1.5) * .085, .003, 0); g.add(b); return m; });
    return { g, tick: t => ms.forEach((m, i) => { m.rotation.y = t * .6 + i; }) }; },
  "Mistura": L => { const g = new THREE.Group(), cp = copoC(L, [["sal", .07]]); cp.position.x = -.07; const cx = caixaMols([["H2O", 12], ["Na", 4], ["Cl", 4]], .1, "liq"); cx.position.x = .07; const e = placa("H₂O + Na⁺ + Cl⁻", .085, .022); e.position.set(.07, .125, 0); g.add(cp, cx, e); let t0 = 0;
    return { g, tick: t => { cx.userData.mover(Math.min(.05, t - t0)); t0 = t; } }; },
  "Homogênea × heterogênea": L => { const g = new THREE.Group(), a = copoC(L, [["sal", .075]]), b = copoC(L, [["agua", .045], ["oleo", .03]]); a.position.x = -.05; b.position.x = .05;
    const pa = placa("1 fase", .05, .02), pb = placa("2 fases", .05, .02); pa.position.set(-.05, .13, 0); pb.position.set(.05, .13, 0); g.add(a, b, pa, pb);
    const gotas = Array.from({ length: 6 }, (_, i) => { const m = malha(new THREE.SphereGeometry(.004 + rnd() * .003, 16, 12), fis({ color: 0xe7b829, transparent: true, opacity: .85 }), .05 + (rnd() - .5) * .04, .01, (rnd() - .5) * .04); m.userData.f = i / 6; g.add(m); return m; });
    return { g, tick: t => { gotas.forEach(m => { const k = (t * .25 + m.userData.f) % 1; m.position.y = .008 + k * .04; m.visible = k < .95; }); brilhar(b.userData.camadas, ciclo(t, 4)); } }; },
  "Misturas sólidas, líquidas e gasosas": L => { const g = new THREE.Group();
    const lat = malha(new THREE.BoxGeometry(.05, .02, .03), std({ color: 0xd9b24a, metalness: .9, roughness: .25 }), -.12, .01, 0);
    const gr = malha(new THREE.DodecahedronGeometry(.026, 1), std({ map: L.base.texGranulado("#9a9a9a", ["#e8e2dc", "#2a2a2a", "#c98a78"], 1400), roughness: .7, flatShading: true }), -.05, .022, 0); gr.scale.set(1.2, .85, 1);
    const cp = copoC(L, [["agua", .06]]); cp.position.x = .03; const b = new THREE.Group(), bal = malha(new THREE.SphereGeometry(.03, 32, 24), fis({ color: 0x5aa0e8, roughness: .2, clearcoat: 1, transparent: true, opacity: .85 }), 0, .07, 0); bal.scale.y = 1.15; b.add(bal, malha(new THREE.CylinderGeometry(.0008, .0008, .035, 6), std({ color: 0xeeeeee }), 0, .02, 0)); b.position.x = .11;
    const ps = [["latão", -.12, .04], ["granito", -.05, .06], ["água + álcool", .03, .11], ["ar", .11, .12]].map(([s, x, y]) => { const p = placa(s, s.length > 8 ? .075 : .045, .02); p.position.set(x, y, 0); g.add(p); return p; });
    g.add(lat, gr, cp, b); return { g, tick: t => { flutuar(b, t, 0, .004, 1.2); gr.rotation.y = t * .3; } }; },
  "Solução, coloide e suspensão": L => { const g = new THREE.Group(), xs = [-.09, 0, .09], cs = [copoC(L, [["sal", .08]]), copoC(L, [["agua", .08]]), copoC(L, [["barro", .08]])];
    cs[1].userData.camadas[0].material.color.set(0xf4f1ea); cs[1].userData.camadas[0].material.opacity = .55; cs[2].userData.camadas[0].material.opacity = .45;
    cs.forEach((c, i) => { c.position.x = xs[i]; g.add(c); const p = placa(["solução", "coloide", "suspensão"][i], .06, .02); p.position.set(xs[i], .13, 0); g.add(p); });
    const laser = malha(new THREE.BoxGeometry(.03, .016, .016), std({ color: 0x333333 }), -.16, .045, 0), feixe = new THREE.MeshBasicMaterial({ color: 0xff2020, transparent: true, opacity: .9 });
    const seg = (x0, x1, r, op) => { const m = malha(new THREE.CylinderGeometry(r, r, x1 - x0, 10), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }), (x0 + x1) / 2, .045, 0); m.rotation.z = PI / 2; g.add(m); return m; };
    seg(-.145, .13, .0012, .9); const tyn = seg(-.03, .03, .006, .55); seg(-.12, -.06, .0016, .2);
    const sed = new THREE.InstancedMesh(new THREE.SphereGeometry(.0022, 8, 6), std({ color: 0x7a5a3a, roughness: 1 }), 70), d = new THREE.Object3D(), S = Array.from({ length: 70 }, () => [(rnd() - .5) * .05, rnd(), (rnd() - .5) * .05, rnd()]); g.add(laser, sed);
    return { g, tick: t => { tyn.material.opacity = .45 + Math.sin(t * 3) * .1; const k = ciclo(t, 8); S.forEach(([x, y, z, f], i) => { const yy = Math.max(.006 + f * .006, .006 + y * .075 - entre(k, f * .2, .6 + f * .3) * y * .075); d.position.set(.09 + x, yy, z); d.updateMatrix(); sed.setMatrixAt(i, d.matrix); }); sed.instanceMatrix.needsUpdate = true;
      cs[2].userData.camadas[0].material.opacity = .45 - .3 * entre(k, .1, .8); } }; },
  "Mistura eutética": L => { const g = new THREE.Group(), ch = chapa(L), barra = malha(new THREE.BoxGeometry(.06, .012, .015), std({ color: 0xb9bec4, metalness: .9, roughness: .3 }), 0, .03, 0), poca = malha(new THREE.CylinderGeometry(.03, .03, .002, 40), std({ color: 0xd0d5da, metalness: 1, roughness: .1 }), 0, .025, 0);
    const vis = placa("183 °C", .06, .025, "#c0392b"), leg = placa("solda Sn-Pb 63/37", .09, .02); vis.position.set(0, .08, 0); leg.position.set(0, .055, .05); g.add(ch, barra, poca, vis, leg);
    return { g, tick: t => { const k = ciclo(t, 7), f = entre(k, .2, .8); barra.scale.set(1 - .7 * f, 1 - .8 * f, 1); barra.position.y = .024 + .006 * (1 - .8 * f); poca.scale.set(.3 + f, 1, .3 + f); vis.userData.escrever(k < .2 ? Math.round(25 + 158 * k / .2) + " °C" : k < .8 ? "183 °C" : Math.round(183 + 30 * (k - .8) / .2) + " °C"); } }; },
  "Mistura azeotrópica": L => { const g = new THREE.Group(), ch = chapa(L), bal = L.peca("balao-fundo-redondo", { nivel: .45, cor: 0xe8f4fa }); bal.position.y = .024; const T = (bal.userData.tamanho || { y: .14 }).y;
    const bo = bolhas(30, .02, .035, .07); const fu = fumaca(12, .024 + T, .08); const vis = placa("78,2 °C", .06, .025, "#c0392b"), leg = placa("álcool 95,6% + água", .1, .02); vis.position.set(.08, .1, 0); leg.position.set(0, .03, .06); g.add(ch, bal, bo, fu, vis, leg);
    return { g, tick: t => { bo.userData.mover(t); fu.userData.mover(t); } }; },
  "Elementos ≠ substâncias": () => { const g = new THREE.Group(), a = caixaMols([["O2", 6], ["O3", 5]], .1), b = caixaMols([["H2O", 6], ["H2O2", 5]], .1); a.position.x = -.07; b.position.x = .07;
    const pa = placa("1 elemento, 2 substâncias", .11, .02), pb = placa("2 elementos, 2 substâncias", .11, .02); pa.position.set(-.07, .125, 0); pb.position.set(.07, .125, 0); g.add(a, b, pa, pb); let t0 = 0;
    return { g, tick: t => { const dt = Math.min(.05, t - t0); t0 = t; a.userData.mover(dt); b.userData.mover(dt); } }; }
};

/* ---------- Fases e Componentes ---------- */
function bequerAgua(L, nivel = .55){ return L.peca("bequer", { nivel, cor: 0x7fc8f0 }); }
function contorno(o, cor = 0x2fe0a0){ // casca brilhante em volta de um objeto (fronteira)
  o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), t = b.getSize(V()), c = b.getCenter(V()), r = Math.max(t.x, t.z) / 2 * 1.08;
  const m = malha(new THREE.CylinderGeometry(r, r, t.y * 1.04, 48, 1, true), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .25, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), c.x, c.y, c.z);
  const an = [0, 1].map(i => { const a = malha(new THREE.TorusGeometry(r, .0012, 8, 64), new THREE.MeshBasicMaterial({ color: cor }), c.x, c.y + (i ? 1 : -1) * t.y * .52, c.z); a.rotation.x = PI / 2; return a; }); return [m, ...an];
}
function arVolta(n = 40, R = .16, H = .16){ const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.0025, 8, 6), std({ color: 0x9fb3c8, transparent: true, opacity: .6 }), n), d = new THREE.Object3D(), P = Array.from({ length: n }, () => [rnd() * 6.3, .09 + rnd() * (R - .09), rnd() * H, rnd()]);
  im.userData.mover = t => { P.forEach(([a, r, y, f], i) => { const aa = a + t * .2 * (f + .3); d.position.set(Math.cos(aa) * r, .01 + (y + t * .01 * f) % H, Math.sin(aa) * r); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; }; return im; }
const subir = (o, t, f, y0, y1) => { const k = (t * .5 + f) % 1; o.position.y = y0 + k * (y1 - y0); o.children.forEach(c => c.material && (c.material.opacity = 1 - k)); };
function setasCalor(n, y = .015, r = .09){ const g = new THREE.Group(), ss = Array.from({ length: n }, (_, i) => { const s = seta(0xff7a1a, .03), a = i / n * PI * 2; s.rotation.z = PI / 2; s.position.set(Math.cos(a) * r, y + .02, Math.sin(a) * r); s.rotation.y = -a; s.children.forEach(c => { c.material = c.material.clone(); c.material.transparent = true; }); g.add(s); return s; });
  g.userData.mover = t => ss.forEach((s, i) => { const k = (t * .6 + i / n) % 1, a = i / n * PI * 2, rr = r - k * .03; s.position.x = Math.cos(a) * rr; s.position.z = Math.sin(a) * rr; s.children.forEach(c => c.material.opacity = 1 - k); }); return g; }
function garrafaTermica(){ const g = new THREE.Group(), inox = std({ color: 0xc9ced3, metalness: .95, roughness: .2 }); g.add(malha(new THREE.CylinderGeometry(.03, .03, .13, 48), inox, 0, .065, 0), malha(new THREE.CylinderGeometry(.022, .03, .02, 48), inox, 0, .14, 0), malha(new THREE.CylinderGeometry(.02, .02, .025, 32), std({ color: 0x2b2b2b, roughness: .5 }), 0, .162, 0)); return g; }
function corte(){ const g = garrafaTermica(); const v = malha(new THREE.CylinderGeometry(.024, .024, .11, 40, 1, true), fis({ color: 0xffffff, metalness: 1, roughness: .05, side: THREE.BackSide }), 0, .062, 0); g.add(v); return g; }

export const CENAS_FASES = {
  "Sistema": L => { const g = new THREE.Group(), bq = bequerAgua(L); g.add(bq); const [cas, ...an] = contorno(bq); const p = placa("sistema", .055, .022); p.position.set(0, .13, 0); g.add(cas, ...an, p);
    return { g, tick: t => { cas.material.opacity = .18 + Math.sin(t * 2) * .08; } }; },
  "Vizinhança": L => { const g = new THREE.Group(), bq = bequerAgua(L); const ar = arVolta(); const p = placa("vizinhança: ar, mesa, luz...", .12, .022); p.position.set(0, .15, 0); const m = malha(new THREE.CylinderGeometry(.18, .18, .006, 64), std({ color: 0xc9a77a, roughness: .7 }), 0, -.003, 0); g.add(m, bq, ar, p);
    return { g, tick: t => ar.userData.mover(t) }; },
  "Fronteira": L => { const g = new THREE.Group(), bq = bequerAgua(L); g.add(bq); const [cas, ...an] = contorno(bq, 0xffd24a); cas.material.opacity = .4; const p = placa("fronteira: as paredes e a superfície", .14, .022); p.position.set(0, .13, 0); g.add(cas, ...an, p);
    return { g, tick: t => { const k = .3 + .25 * Math.sin(t * 3); cas.material.opacity = k; an.forEach(a => a.scale.setScalar(1 + .02 * Math.sin(t * 3))); } }; },
  "Sistema aberto": L => { const g = new THREE.Group(), ch = chapa(L), bq = bequerAgua(L, .5); bq.position.y = .024; const T = (bq.userData.tamanho || { y: .09 }).y; const fu = fumaca(16, .024 + T * .7, .1), bo = bolhas(24, .02, .03, .024 + T * .45), ca = setasCalor(6);
    const pm = placa("matéria sai (vapor)", .09, .02), pe = placa("energia entra (calor)", .1, .02); pm.position.set(0, .024 + T + .1, 0); pe.position.set(0, .005, .1); g.add(ch, bq, fu, bo, ca, pm, pe);
    return { g, tick: t => { fu.userData.mover(t); bo.userData.mover(t); ca.userData.mover(t); } }; },
  "Sistema fechado": L => { const g = new THREE.Group(), ch = chapa(L), bal = L.peca("balao-fundo-redondo", { nivel: .35, cor: 0x7fc8f0 }); bal.position.y = .024; const T = (bal.userData.tamanho || { y: .14 }).y;
    const rolha = malha(new THREE.CylinderGeometry(.011, .009, .018, 24), L.base.M.cortica ? L.base.M.cortica() : std({ color: 0xb98a55 }), 0, .024 + T + .002, 0); const ca = setasCalor(6);
    const gotas = Array.from({ length: 10 }, (_, i) => { const m = malha(new THREE.SphereGeometry(.0016, 8, 6), fis({ color: 0xffffff, transparent: true, opacity: .7 }), (rnd() - .5) * .04, .024 + T * .6, (rnd() - .5) * .04); m.userData.f = i / 10; g.add(m); return m; });
    const pm = placa("a matéria fica dentro", .09, .02), pe = placa("energia entra (calor)", .1, .02); pm.position.set(0, .024 + T + .05, 0); pe.position.set(0, .005, .1); g.add(ch, bal, rolha, ca, pm, pe);
    return { g, tick: t => { ca.userData.mover(t); gotas.forEach(m => { const k = (t * .3 + m.userData.f) % 1; m.position.y = .03 + T * (.35 + .4 * (k < .5 ? k * 2 : 2 - k * 2)); }); } }; },
  "Sistema isolado": () => { const g = new THREE.Group(), gt = garrafaTermica(), ct = corte(); gt.position.x = -.05; ct.position.x = .05; ct.children.slice(0, 3).forEach(c => { c.material = c.material.clone(); c.material.transparent = true; c.material.opacity = .35; c.material.depthWrite = false; });
    const x = placa("não troca matéria nem energia (ideal)", .15, .022); x.position.set(0, .2, 0); const pv = placa("vácuo entre as paredes", .1, .02); pv.position.set(.05, .09, .06); g.add(gt, ct, x, pv);
    return { g, tick: t => { g.rotation.y = Math.sin(t * .4) * .3; } }; },
  "Fase": L => { const g = new THREE.Group(), cp = copoC(L, [["areia", .02], ["agua", .045], ["oleo", .03]], .04, .12); g.add(cp); const p = placa("fase", .045, .02); g.add(p);
    return { g, tick: t => { const k = ciclo(t, 4.5), i = Math.floor(k * 3), ms = cp.userData.camadas; brilhar(ms, k); const m = ms[i]; p.position.set(.07, m.position.y, 0); p.userData.escrever(["fase 1: areia", "fase 2: água", "fase 3: óleo"][i]); p.scale.set(.075, .02, 1); } }; },
  "Componente": L => { const g = new THREE.Group(), cp = copoC(L, [["sal", .075]]); cp.position.x = -.06; const cx = caixaMols([["H2O", 10], ["NaCl", 4]], .1, "liq"); cx.position.x = .07;
    const p = placa("2 componentes: H₂O e NaCl", .12, .022); p.position.set(.01, .13, 0); g.add(cp, cx, p); let t0 = 0;
    return { g, tick: t => { cx.userData.mover(Math.min(.05, t - t0)); t0 = t; } }; },
  "Interface": L => { const g = new THREE.Group(), cp = copoC(L, [["agua", .05], ["oleo", .035]], .04, .11); g.add(cp); const plano = malha(new THREE.CylinderGeometry(.039, .039, .0015, 48), new THREE.MeshBasicMaterial({ color: 0x2fe0a0, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }), 0, .053, 0);
    const p = placa("interface (não é uma fase)", .11, .02); p.position.set(.06, .053, .03); g.add(plano, p); return { g, tick: t => { plano.material.opacity = .5 + .35 * Math.sin(t * 3); } }; },
  "Sistema homogêneo": L => { const g = new THREE.Group(), cp = copoC(L, [["sal", .08]]); g.add(cp); const lupa = new THREE.Group(), cx = caixaMols([["H2O", 10], ["Na", 3], ["Cl", 3]], .07, "liq"); lupa.add(cx); lupa.position.set(.09, .02, 0); const p = placa("igual em todos os pontos", .1, .02); p.position.set(0, .13, 0); g.add(lupa, p); let t0 = 0;
    return { g, tick: t => { cx.userData.mover(Math.min(.05, t - t0)); t0 = t; } }; },
  "Sistema heterogêneo": L => { const g = new THREE.Group(), cp = copoC(L, [["areia", .02], ["agua", .04], ["oleo", .03]], .04, .12); g.add(cp); const p = placa("mais de uma fase", .08, .02); p.position.set(0, .14, 0); g.add(p);
    return { g, tick: t => brilhar(cp.userData.camadas, ciclo(t, 4.5)) }; },
  "Monofásico": L => { const g = new THREE.Group(), cp = copoC(L, [["acucar", .075]]); g.add(cp); const cub = malha(new THREE.BoxGeometry(.014, .014, .014), fis({ color: 0xffffff, roughness: .4 }), 0, .065, 0); g.add(cub); const p = placa("1 fase: açúcar dissolvido", .11, .02); p.position.set(0, .13, 0); g.add(p);
    return { g, tick: t => { const k = ciclo(t, 6), c = entre(k, 0, .25), d = entre(k, .3, .9); cub.position.y = .065 - .055 * c; cub.scale.setScalar(Math.max(.01, 1 - d)); cub.visible = d < .99; } }; },
  "Bifásico": L => { const g = new THREE.Group(), cp = copoC(L, [["agua", .07]]); g.add(cp); const gs = [0, 1, 2].map(i => { const c = cuboGelo(L, .018); c.position.set((i - 1) * .02, .07, (i % 2) * .01); c.rotation.y = i; g.add(c); return c; });
    const p = placa("2 fases: água e gelo (1 componente)", .14, .02); p.position.set(0, .13, 0); g.add(p); return { g, tick: t => gs.forEach((c, i) => { flutuar(c, t + i, .072); c.rotation.y = i + Math.sin(t * .6 + i) * .2; }) }; },
  "Trifásico": L => { const g = new THREE.Group(), cp = copoC(L, [["areia", .02], ["agua", .04], ["oleo", .03]], .04, .12); g.add(cp); const p = placa("3 fases: areia, água e óleo", .12, .02); p.position.set(0, .14, 0); g.add(p);
    return { g, tick: t => brilhar(cp.userData.camadas, ciclo(t, 4.5)) }; },
  "Tetrafásico": L => { const g = new THREE.Group(), cp = copoC(L, [["areia", .02], ["agua", .04], ["oleo", .03]], .042, .12); g.add(cp); const gl = cuboGelo(L, .02); gl.position.set(0, .06, 0); g.add(gl);
    const p = placa("4 fases: areia, água, gelo e óleo", .14, .02); p.position.set(0, .14, 0); g.add(p);
    return { g, tick: t => { brilhar(cp.userData.camadas, ciclo(t, 6)); flutuar(gl, t, .062); gl.material.emissive?.set(Math.floor(ciclo(t, 6) * 4) === 3 ? 0x335566 : 0); } }; },
  "Polifásico": L => { const g = new THREE.Group(), cp = copoC(L, [["areia", .015], ["mel", .025], ["deterg", .022], ["agua", .025], ["oleo", .022], ["alcool", .022]], .032, .16); g.add(cp);
    const roll = malha(new THREE.CylinderGeometry(.006, .006, .012, 20), std({ color: 0xb98a55, roughness: .8 }), 0, .136, 0), uva = malha(new THREE.SphereGeometry(.007, 20, 16), fis({ color: 0x6a1b5a, roughness: .3, clearcoat: .8 }), .01, .052, 0); g.add(roll, uva);
    const nomes = ["areia", "mel", "detergente", "água", "óleo", "álcool"], p = placa("", .07, .02); g.add(p);
    return { g, tick: t => { const k = ciclo(t, 9), i = Math.floor(k * 6), m = cp.userData.camadas[i]; brilhar(cp.userData.camadas, k); p.position.set(.075, m.position.y, 0); p.userData.escrever(nomes[i]); flutuar(roll, t, .137); } }; }
};

/* um pouco mais de margem nas miniaturas, para as etiquetas caberem */
[CENAS_SUB, CENAS_FASES].forEach(M => Object.keys(M).forEach(k => { const f = M[k]; M[k] = L => { const r = f(L); r.zoom = r.zoom || 1.18; return r; }; }));
