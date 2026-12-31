/* SeparaLab 360° · Matéria em 3D: uma pequena cena animada para cada conceito da Central Matéria.
   Um único renderizador WebGL desenha todas as miniaturas (o navegador limita o número de contextos 3D);
   cada cartão recebe só uma imagem 2D, atualizada enquanto o cartão está na tela. Clicar abre a cena
   grande, que gira com o dedo ou o mouse. Peças de laboratório vêm do LABQUIM; o resto é criado aqui. */
import * as THREE from "three";
import { carregarLab, reduz } from "./bequer3d.js?v=20261226s";
import { esc } from "./util.js?v=20261226s";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = o => new THREE.MeshStandardMaterial(o), fis = o => new THREE.MeshPhysicalMaterial(o);
const malha = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; };
const agua = () => fis({ color: 0x8fd3f0, transparent: true, opacity: .5, roughness: .03, clearcoat: 1, depthWrite: false });
const gelo = () => fis({ color: 0xe8f7ff, transparent: true, opacity: .72, roughness: .12, clearcoat: 1, transmission: .25, thickness: .01 });
const vidroCopo = () => fis({ color: 0xffffff, transparent: true, opacity: .18, roughness: .02, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
const madeira = (L, c = 0xffffff) => { const m = L.base.M.madeira().clone(); m.color.set(c); return m; };
const ciclo = (t, T) => (t % T) / T;                 // 0 → 1 a cada T segundos
const suave = x => x * x * (3 - 2 * x);
const entre = (x, a, b) => suave(Math.min(1, Math.max(0, (x - a) / (b - a))));

function cuboGelo(L, a){ const m = new THREE.Mesh(new THREE.BoxGeometry(a, a, a), gelo()); return m; }
function copo(R = .03, H = .08){ // copo de vidro simples
  const g = new THREE.Group(); g.add(malha(new THREE.CylinderGeometry(R, R * .9, H, 48, 1, true), vidroCopo(), 0, H / 2, 0), malha(new THREE.CylinderGeometry(R * .9, R * .9, .003, 48), vidroCopo(), 0, .0015, 0)); return g;
}
function bolhas(n, R, y0, y1, r = .0018){
  const geo = new THREE.SphereGeometry(r, 10, 8), m = fis({ color: 0xffffff, transparent: true, opacity: .55, roughness: 0, clearcoat: 1 }), im = new THREE.InstancedMesh(geo, m, n), d = new THREE.Object3D();
  const sem = Array.from({ length: n }, (_, i) => [Math.random() * 6.28, Math.random() * R * .85, Math.random()]);
  im.userData.mover = (t, forca = 1) => { sem.forEach(([a, rr, f], i) => { const k = (f + t * .35 * forca) % 1; d.position.set(Math.cos(a) * rr, y0 + k * (y1 - y0), Math.sin(a) * rr); d.scale.setScalar(forca > 0 ? .6 + k : 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; };
  return im;
}
function fumaca(n, y0, alt = .08){
  const geo = new THREE.SphereGeometry(.008, 12, 10), ms = [], g = new THREE.Group();
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, std({ color: 0xffffff, transparent: true, opacity: .3, depthWrite: false, roughness: 1 })); m.userData.f = i / n; m.userData.a = Math.random() * 6.28; g.add(m); }
  g.userData.mover = (t, forca = 1) => g.children.forEach(m => { const k = (m.userData.f + t * .25) % 1; m.position.set(Math.cos(m.userData.a) * .01 + Math.sin(t + m.userData.a) * .006 * k, y0 + k * alt, Math.sin(m.userData.a) * .01); m.scale.setScalar(.5 + 1.6 * k); m.material.opacity = .32 * (1 - k) * forca; });
  return g;
}
function particulas(n, caixa, cor = 0x2f86de){ // pontos para modelos de partículas
  const geo = new THREE.SphereGeometry(caixa * .055, 16, 12), m = fis({ color: cor, roughness: .25, clearcoat: .6 }), im = new THREE.InstancedMesh(geo, m, n);
  const d = new THREE.Object3D(), lado = Math.ceil(Math.cbrt(n)), passo = caixa * .8 / lado, v = Array.from({ length: n }, () => V(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize());
  const pos = Array.from({ length: n }, (_, i) => V((i % lado - (lado - 1) / 2) * passo, (Math.floor(i / lado) % lado) * passo + caixa * .1, (Math.floor(i / lado / lado) - (lado - 1) / 2) * passo));
  const gas = pos.map(p => p.clone());
  im.userData.mover = (t, estado, dt = .03) => { // estado 0 sólido, 1 líquido, 2 gás
    pos.forEach((p, i) => {
      if (estado === 0) d.position.set(p.x + Math.sin(t * 20 + i) * passo * .06, p.y + Math.cos(t * 23 + i * 1.7) * passo * .06, p.z);
      else if (estado === 1) { const a = t * .7 + i * 2.1; d.position.set(Math.sin(a) * caixa * .3 * ((i % 5) / 5 + .3), caixa * .08 + (i % lado) * passo * .45 + Math.abs(Math.sin(a * 1.3)) * passo * .3, Math.cos(a * .8) * caixa * .3 * ((i % 4) / 4 + .3)); }
      else { const q = gas[i]; q.addScaledVector(v[i], dt * caixa * 1.6); ["x", "z"].forEach(k => { if (Math.abs(q[k]) > caixa * .45) { v[i][k] *= -1; q[k] = Math.sign(q[k]) * caixa * .45; } }); if (q.y < caixa * .05 || q.y > caixa * .95) { v[i].y *= -1; q.y = Math.min(caixa * .95, Math.max(caixa * .05, q.y)); } d.position.copy(q); }
      d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    }); im.instanceMatrix.needsUpdate = true; };
  return im;
}
function caixaVidro(a){ const g = new THREE.Group(); const m = fis({ color: 0xdff3ff, transparent: true, opacity: .12, roughness: .02, side: THREE.DoubleSide, depthWrite: false }); g.add(malha(new THREE.BoxGeometry(a, a, a), m, 0, a / 2, 0));
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(a, a, a)), new THREE.LineBasicMaterial({ color: 0x9bb7c9 }))); g.children[1].position.y = a / 2; return g; }
function prego(m){ const g = new THREE.Group(); g.add(malha(new THREE.CylinderGeometry(.0022, .0022, .07, 16), m, 0, .035, 0), malha(new THREE.CylinderGeometry(.0065, .0065, .002, 24), m, 0, .071, 0), malha(new THREE.ConeGeometry(.0022, .008, 16), m, 0, -.004, 0)); g.children[2].rotation.x = Math.PI; return g; }
function cadeira(L){
  const g = new THREE.Group(), m = madeira(L, 0xf2d2a9), b = (w, h, d, x, y, z) => g.add(malha(new THREE.BoxGeometry(w, h, d), m, x, y, z));
  b(.1, .008, .1, 0, .1, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, k]) => b(.008, .1, .008, i * .045, .05, k * .045));
  [-1, 1].forEach(i => b(.008, .1, .008, i * .045, .155, -.045)); b(.1, .03, .006, 0, .19, -.045); b(.1, .012, .006, 0, .14, -.045); return g;
}
function balao(cor = 0xe23b3b){
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(.045, 48, 36); geo.scale(1, 1.18, 1);
  const b = malha(geo, fis({ color: cor, roughness: .18, clearcoat: 1, clearcoatRoughness: .08, sheen: .3 }), 0, .2, 0);
  const no = malha(new THREE.ConeGeometry(.007, .012, 16), fis({ color: cor, roughness: .3 }), 0, .2 - .053 - .004, 0); no.rotation.x = Math.PI;
  const fio = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .143, 0), V(.008, .1, 0), V(-.006, .05, 0), V(.004, 0, 0)]), 40, .0008, 6), std({ color: 0xeeeeee }));
  g.add(b, no, fio); return g;
}

/* ---------- uma cena por conceito: { g, tick(t), estado } ---------- */
const CENAS = {
  "Matéria": L => { const g = new THREE.Group(), b = balao(); g.add(b); const pedra = malha(new THREE.DodecahedronGeometry(.025, 1), L.base.M.porcelanaFosca().clone(), .09, .022, .02); pedra.material.color.set(0x8b8178); pedra.scale.set(1.2, .8, 1); g.add(pedra);
    const cp = copo(.024, .07), ag = malha(new THREE.CylinderGeometry(.022, .021, .05, 40), agua(), 0, .025, 0); cp.add(ag); cp.position.set(-.09, 0, .02); g.add(cp);
    return { g, tick: t => { b.position.y = Math.sin(t * 1.4) * .008; b.rotation.z = Math.sin(t * .9) * .05; } }; },
  "Corpo": L => { const g = new THREE.Group(), bl = malha(new THREE.BoxGeometry(.12, .06, .07), madeira(L), 0, .03, 0); const p = malha(new THREE.DodecahedronGeometry(.03, 1), std({ color: 0x8d8a85, roughness: .9, flatShading: true }), .11, .028, .03); p.scale.set(1.2, .9, 1);
    g.add(bl, p); return { g, tick: t => { bl.rotation.y = Math.sin(t * .5) * .4; } }; },
  "Objeto": L => { const g = new THREE.Group(), tora = malha(new THREE.CylinderGeometry(.03, .03, .12, 32), madeira(L, 0xc9925c), -.13, .03, 0); tora.rotation.z = Math.PI / 2;
    const tab = malha(new THREE.BoxGeometry(.1, .008, .04), madeira(L, 0xf2d2a9), 0, .004, 0), ca = cadeira(L); ca.position.x = .13; g.add(tora, tab, ca);
    const set = [tora, tab, ca]; return { g, tick: t => { const k = Math.floor(ciclo(t, 6) * 3); set.forEach((o, i) => { const s = i === k ? 1.08 + Math.sin(t * 6) * .02 : 1; o.scale.setScalar(s); }); } }; },
  "Massa": L => { const g = new THREE.Group(), bal = L.peca("balanca", { leitura: "151.2" }); g.add(bal);
    const maca = malha(new THREE.SphereGeometry(.03, 40, 30), fis({ color: 0xc8262b, roughness: .35, clearcoat: .8 }), 0, .14, -.044); maca.scale.set(1, .9, 1);
    const cab = malha(new THREE.CylinderGeometry(.0015, .0015, .015, 8), std({ color: 0x5a3a1a }), 0, .171, -.044); g.add(maca, cab); return { g, tick: () => {} }; },
  "Volume": L => { const g = new THREE.Group(), pr = L.peca("proveta", { nivel: .5, cor: 0x6fc7ec }); g.add(pr);
    const cubo = malha(new THREE.BoxGeometry(.04, .04, .04), fis({ color: 0x5fb0ff, transparent: true, opacity: .35, roughness: .1 }), .09, .02, 0); const ar = new THREE.LineSegments(new THREE.EdgesGeometry(cubo.geometry), new THREE.LineBasicMaterial({ color: 0x1b5d99 })); cubo.add(ar); g.add(cubo);
    const ga = malha(new THREE.CylinderGeometry(.022, .024, .12, 40), fis({ color: 0x8fd3f0, transparent: true, opacity: .35, roughness: .05, side: THREE.DoubleSide }), -.1, .06, 0); g.add(ga);
    return { g, tick: t => { cubo.rotation.y = t * .6; } }; },
  "Estados físicos": L => { const g = new THREE.Group(), cg = cuboGelo(L, .035); cg.position.set(-.1, .018, 0); cg.rotation.y = .4;
    const bq = L.peca("bequer", { nivel: .55, cor: 0x7fcaf0 }); const sb = L.peca("bequer", { nivel: .4, cor: 0x7fcaf0 }); sb.position.x = .1; const fu = fumaca(14, .07, .1); fu.position.x = .1; g.add(cg, bq, sb, fu);
    return { g, tick: t => { fu.userData.mover(t); cg.rotation.y = .4 + Math.sin(t) * .1; } }; },
  "Organização das partículas": () => { const g = new THREE.Group(), a = .09, ps = [0, 1, 2].map(i => { const c = caixaVidro(a); c.position.x = (i - 1) * .12; const p = particulas(27, a, [0x4aa3ff, 0x2f86de, 0x8fc6ff][i]); c.add(p); g.add(c); return p; });
    return { g, tick: t => ps.forEach((p, i) => p.userData.mover(t, i)), vista: [.12, .3, 1] }; },
  "Propriedades gerais": L => { const g = new THREE.Group(), pr = L.peca("proveta", { nivel: .45, cor: 0x7fcaf0 }); g.add(pr); const T = pr.userData.tamanho || { y: .3 };
    const pedra = malha(new THREE.DodecahedronGeometry(.008, 1), std({ color: 0x6d6a66, roughness: .9, flatShading: true }), 0, T.y * 1.1, 0); g.add(pedra);
    const liq = []; pr.traverse(o => { if (o.isMesh && o.material && o.material.opacity < .9 && o.material.color && o.material.color.getHex() === new THREE.Color(0x7fcaf0).getHex()) liq.push(o); });
    return { g, tick: t => { const k = ciclo(t, 5), cai = entre(k, .05, .4); pedra.position.y = T.y * 1.1 - cai * (T.y * 1.1 - .012); liq.forEach(o => o.scale.y = 1 + .12 * entre(k, .3, .45)); } }; },
  "Propriedades específicas": L => { const g = new THREE.Group(), cp = copo(.075, .1); cp.add(malha(new THREE.CylinderGeometry(.072, .068, .085, 56), agua(), 0, .0425, 0)); g.add(cp);
    const a = .022, cort = malha(new THREE.BoxGeometry(a, a, a), L.base.M.cortica(), -.035, .08, 0), gl = cuboGelo(L, a), fe = malha(new THREE.BoxGeometry(a, a, a), std({ color: 0x55595e, metalness: .85, roughness: .35 }), .035, a / 2 + .003, 0);
    gl.position.set(0, .075, .02); g.add(cort, gl, fe); return { g, tick: t => { cort.position.y = .083 + Math.sin(t * 1.5) * .002; gl.position.y = .077 + Math.sin(t * 1.3 + 1) * .002; cort.rotation.y = t * .3; } }; },
  "Propriedades físicas": L => { const g = new THREE.Group(), bq = L.peca("bequer", { nivel: .6, cor: 0x8fd3f0 }); bq.scale.setScalar(2.2); g.add(bq); const t0 = bq.userData.tamanho || { x: .07, y: .09 }, T = { x: t0.x * 2.2, y: t0.y * 2.2 };
    const te = L.peca("termometro"); te.position.set(.02, .012, 0); te.rotation.z = -.1; g.add(te); const bo = bolhas(30, T.x * .4, .01, T.y * .55); g.add(bo);
    const fu = fumaca(10, T.y * .9, .08); g.add(fu); return { g, tick: t => { bo.userData.mover(t); fu.userData.mover(t); } }; },
  "Propriedades químicas": () => { const g = new THREE.Group(), m = std({ color: 0x9aa0a6, metalness: .9, roughness: .3 }), p = prego(m); p.rotation.z = Math.PI / 2; p.position.set(.035, .006, 0); g.add(p);
    const m2 = m.clone(), p2 = prego(m2); p2.rotation.z = Math.PI / 2; p2.position.set(.035, .006, .04); g.add(p2);
    const ferr = new THREE.Color(0x9aa0a6), oxid = new THREE.Color(0x8a3d16);
    const vela = malha(new THREE.CylinderGeometry(.011, .011, .06, 32), fis({ color: 0xfbf4e2, roughness: .5, sheen: .4 }), -.06, .03, -.03);
    const ch = malha(new THREE.SphereGeometry(.007, 20, 16), std({ color: 0xffc040, emissive: 0xff8a00, emissiveIntensity: 1.6, transparent: true, opacity: .9, depthWrite: false }), -.06, .074, -.03); ch.scale.set(1, 2.2, 1);
    const pav = malha(new THREE.CylinderGeometry(.0009, .0009, .008, 8), std({ color: 0x222222 }), -.06, .063, -.03); g.add(vela, ch, pav);
    return { g, tick: t => { const k = entre(ciclo(t, 7), .1, .8); m2.color.copy(ferr).lerp(oxid, k); m2.metalness = .9 - .8 * k; m2.roughness = .3 + .6 * k; ch.scale.set(1 + Math.sin(t * 13) * .08, 2.2 + Math.sin(t * 9) * .3, 1); } }; },
  "Propriedades organolépticas": L => { const g = new THREE.Group(), vr = L.peca("vidro-relogio"), vr2 = L.peca("vidro-relogio"); vr.position.x = -.06; vr2.position.x = .06; g.add(vr, vr2);
    const enx = malha(new THREE.ConeGeometry(.03, .018, 40), std({ map: L.base.texGranulado("#e8c81f", ["#f5dc3c", "#c9a50f", "#fff07a"]), roughness: .95 }), -.06, .016, 0); g.add(enx);
    const sal = new THREE.InstancedMesh(new THREE.BoxGeometry(.006, .006, .006), fis({ color: 0xffffff, roughness: .15, clearcoat: 1, transparent: true, opacity: .9 }), 40), d = new THREE.Object3D();
    for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = Math.random() * .025; d.position.set(.06 + Math.cos(a) * r, .01 + Math.random() * .008, Math.sin(a) * r); d.rotation.set(Math.random(), Math.random(), Math.random()); d.updateMatrix(); sal.setMatrixAt(i, d.matrix); } g.add(sal);
    return { g, tick: t => { g.rotation.y = Math.sin(t * .4) * .3; } }; },
  "Fenômeno físico": L => { const g = new THREE.Group(), pr = malha(new THREE.CylinderGeometry(.07, .07, .004, 48), L.base.M.porcelana(), 0, .002, 0), cg = cuboGelo(L, .04), poca = malha(new THREE.CylinderGeometry(.03, .03, .002, 40), agua(), 0, .005, 0); g.add(pr, cg, poca);
    return { g, tick: t => { const k = entre(ciclo(t, 6), .05, .85), s = 1 - .85 * k; cg.scale.set(s, s * (1 - .2 * k), s); cg.position.y = .004 + .02 * s * (1 - .2 * k); poca.scale.set(.4 + 1.6 * k, 1, .4 + 1.6 * k); } }; },
  "Fenômeno químico": L => { const g = new THREE.Group(), cp = copo(.03, .1); cp.add(malha(new THREE.CylinderGeometry(.028, .027, .075, 48), agua(), 0, .0375, 0)); g.add(cp);
    const com = malha(new THREE.CylinderGeometry(.012, .012, .004, 32), std({ color: 0xffffff, roughness: .9 }), 0, .005, 0); const bo = bolhas(60, .025, .005, .075, .0014); g.add(com, bo);
    return { g, tick: t => { const k = ciclo(t, 8), s = 1 - .9 * entre(k, .05, .9); com.scale.set(s, 1, s); bo.userData.mover(t * 2, s > .15 ? 1 : 0); } }; },
  "Mudanças de estado": L => { const g = new THREE.Group(), bq = L.peca("bequer", { nivel: .01, cor: 0x8fd3f0 }); g.add(bq); const T = bq.userData.tamanho || { x: .07, y: .09 };
    const cg = cuboGelo(L, .028); cg.position.y = .016; const liq = malha(new THREE.CylinderGeometry(T.x * .45, T.x * .45, .04, 40), agua(), 0, .02, 0); const fu = fumaca(14, .05, .1), bo = bolhas(24, T.x * .38, .006, .038); g.add(cg, liq, fu, bo);
    return { g, tick: t => { const k = ciclo(t, 10), fund = entre(k, .05, .35), ev = entre(k, .55, .95); cg.visible = fund < 1; cg.scale.setScalar(Math.max(.01, 1 - fund)); liq.scale.y = Math.max(.01, fund * (1 - ev)); liq.position.y = .02 * liq.scale.y; bo.visible = k > .45 && ev < 1; bo.userData.mover(t); fu.userData.mover(t, k > .45 ? 1 : 0); } }; },
  "Reversível × irreversível": L => { const g = new THREE.Group(), cg = cuboGelo(L, .03), po = malha(new THREE.CylinderGeometry(.022, .022, .002, 40), agua(), -.07, .002, 0); cg.position.set(-.07, .015, 0); g.add(cg, po);
    const fr = malha(new THREE.CylinderGeometry(.045, .04, .006, 40), std({ color: 0x2b2b2e, metalness: .6, roughness: .4 }), .07, .003, 0); const cl = malha(new THREE.CylinderGeometry(.03, .032, .003, 30), std({ color: 0xfbfaf3, roughness: .6 }), .07, .0075, 0);
    const gema = malha(new THREE.SphereGeometry(.011, 24, 16), fis({ color: 0xffb21a, roughness: .25, clearcoat: .8 }), .07, .009, 0); gema.scale.y = .55; g.add(fr, cl, gema);
    return { g, tick: t => { const k = ciclo(t, 6), f = k < .5 ? entre(k, 0, .4) : 1 - entre(k, .5, .9), s = 1 - .8 * f; cg.scale.setScalar(s); cg.position.y = .015 * s; po.scale.set(.5 + f, 1, .5 + f); } }; },
  "Conservação da massa": L => { const g = new THREE.Group(), bal = L.peca("balanca", { leitura: "152.0" }); g.add(bal); const er = L.peca("erlenmeyer", { nivel: .25, cor: 0xf3ecd2 }); er.scale.setScalar(.75); er.position.set(0, .1065, -.044); g.add(er);
    const Te = (er.userData.tamanho || { y: .13 }).y * .75, b = balao(0x2fa86b); b.scale.setScalar(.5); b.children[2].visible = false; b.position.set(0, .1065 + Te - .2 * .5 + .02, -.044); g.add(b);
    return { g, tick: t => { const k = entre(ciclo(t, 6), .1, .7); b.children[0].scale.setScalar(.35 + .65 * k); } }; }
};

/* ---------- miniaturas: um renderizador, várias cenas ---------- */
let R = null, L = null;
async function prep(){ if (R) return true; L = await carregarLab().catch(() => null); if (!L || !L.suporta3D()) return false;
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.outputColorSpace = THREE.SRGBColorSpace; R.setClearColor(0, 0); return true; }
function montarCena(nome, mapa = CENAS, asp = 1.4){
  const fc = mapa[nome]; if (!fc) return null; const cena = new THREE.Scene(); L.luzes(cena, R); const f = fc(L), { g, tick } = f; cena.add(g);
  const piso = malha(new THREE.CircleGeometry(.4, 48), std({ color: 0xeef2f5, roughness: .95 }), 0, -.0005, 0); piso.rotation.x = -Math.PI / 2; cena.add(piso);
  g.updateMatrixWorld(true); const b = new THREE.Box3(); g.traverse(o => { if (o.isMesh && !o.isInstancedMesh) b.expandByObject(o); }); if (b.isEmpty()) g.traverse(o => { if (o.isInstancedMesh) { o.computeBoundingBox(); b.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); g.traverse(o => { if (o.isSprite && o.visible) { const p = o.getWorldPosition(V()), h = V(o.scale.x / 2, o.scale.y / 2, 0); b.expandByPoint(p.clone().add(h)); b.expandByPoint(p.clone().sub(h)); } }); const t = b.getSize(V()), c = b.getCenter(V());
  const cam = new THREE.PerspectiveCamera(30, asp, .005, 20), tg = Math.tan(15 * Math.PI / 180), dir = V(...(f.vista || [.5, .42, 1])).normalize();
  const r = Math.max(t.y / (2 * tg), Math.hypot(t.x, t.z) / (2 * tg * asp)) * 1.12 * (f.zoom || 1) + Math.max(t.x, t.z) * .35; cam.position.copy(c).addScaledVector(dir, r); cam.lookAt(c);
  g.userData.tamanho = { x: t.x, y: t.y, z: t.z };
  return { cena, cam, g, tick, alvo: c, raio: r };
}
export async function miniaturas(cartoes, { mapa = CENAS, w = 280, h = 200, rotulo = "Ilustração 3D animada: ", classe = "mini3d" } = {}){ // cartoes: [{ nome, el, rotulo }]
  if (!(await prep())) return null;
  const parado = reduz(), lista = cartoes.map(({ nome, el, texto }) => { const s = montarCena(nome, mapa, w / h); if (!s) return null;
    const cv = document.createElement("canvas"); cv.className = classe; cv.width = w; cv.height = h; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", rotulo + (texto || nome)); el.replaceWith(cv); return { ...s, cv, ctx: cv.getContext("2d"), vis: false, nome }; }).filter(Boolean);
  const io = new IntersectionObserver(es => es.forEach(e => { const x = lista.find(l => l.cv === e.target); if (x) x.vis = e.isIntersecting; }));
  lista.forEach(x => io.observe(x.cv));
  const dpr = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(1); const ajusta = () => R.setSize(w * dpr, h * dpr, false); ajusta();
  lista.forEach(x => { x.cv.width = w * dpr; x.cv.height = h * dpr; });
  const desenhar = (x, t) => { if (R.domElement.width !== w * dpr || R.domElement.height !== h * dpr) ajusta(); x.tick(t); R.render(x.cena, x.cam); x.ctx.clearRect(0, 0, x.cv.width, x.cv.height); x.ctx.drawImage(R.domElement, 0, 0); };
  lista.forEach(x => desenhar(x, 1.5));
  let raf = 0, i0 = 0; const t0 = performance.now();
  const loop = () => { raf = requestAnimationFrame(loop); const t = (performance.now() - t0) / 1000, vis = lista.filter(x => x.vis); if (!vis.length) return;
    const n = Math.min(vis.length, 4); for (let k = 0; k < n; k++) desenhar(vis[(i0 + k) % vis.length], t); i0 = (i0 + n) % vis.length; };
  if (!parado) loop();
  return { lista, parar(){ cancelAnimationFrame(raf); io.disconnect(); } };
}

/* ---------- cena grande, para girar e aproximar ---------- */
const MOD = new URL("../../vidrariasequipamentos/", import.meta.url).href, VR = "?v=20261231a";
let rv = null; const carregarRV = () => rv || (rv = import(MOD + "js/rarv.js?v=20261226b"));
function cssRV(){ if (document.getElementById("cssRarv")) return; const l = document.createElement("link"); l.id = "cssRarv"; l.rel = "stylesheet"; l.href = "../vidrariasequipamentos/rarv.css?v=20261226c"; document.head.appendChild(l); }
const tamanho = g => { g.updateMatrixWorld(true); const b = new THREE.Box3(); g.traverse(o => { if (o.isMesh && !o.isInstancedMesh) b.expandByObject(o); }); if (b.isEmpty()) g.traverse(o => { if (o.isInstancedMesh) { o.computeBoundingBox?.(); b.expandByObject(o); } }); const t = b.getSize(V()); g.userData.tamanho = { x: t.x || .1, y: t.y || .1, z: t.z || .1 }; return g; };
export async function abrirGrande(nome, titulo, texto, mapa = CENAS){
  if (!(await prep())) return;
  const ov = document.createElement("div"); ov.className = "m3d-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", titulo);
  ov.innerHTML = `<div class="m3d-caixa"><div class="m3d-topo"><b>${esc(titulo)}</b><button type="button" class="bt mini" data-f>✕ Fechar</button></div><div class="m3d-palco"></div><p class="m3d-tx">${esc(texto)}</p>
    <div class="linha m3d-rv"><button type="button" class="bt mini" data-v="ra" hidden>📱 RA na mesa</button><button type="button" class="bt mini" data-v="caixa">🥽 Óculos VR Box</button><button type="button" class="bt mini" data-v="tela">📱 Bancada virtual</button><button type="button" class="bt mini" data-v="xr" hidden>🕶️ Visor de RV</button></div>
    <p class="dica m3d-msg" role="status">Arraste para girar; pinça ou roda do mouse para aproximar.</p></div>`;
  document.body.appendChild(ov);
  const visor = new L.Visor(ov.querySelector(".m3d-palco"), { autoGirar: true, foto: true }), s = mapa[nome](L); tamanho(s.g); visor.mostrar("materia-" + nome, s.g);
  const t0 = performance.now(), q0 = visor.quadro; visor.quadro = () => { s.tick((performance.now() - t0) / 1000); q0(); }; visor.renderer.setAnimationLoop(reduz() ? q0 : visor.quadro);
  /* RA e RV: a cena vira uma peça temporária do acervo do LABQUIM, com a animação rodando sozinha */
  const ID = "sl-conceito-" + nome.normalize("NFD").replace(/[^\w]+/g, "-").toLowerCase(); let anima = 0;
  const registrarRV = () => { L.CONSTRUTORES[ID] = () => { const s2 = mapa[nome](L); tamanho(s2.g); let tt = 0; clearInterval(anima); anima = setInterval(() => { tt += .033; s2.tick(tt); }, 33); return s2.g; };
    const A = window.LABQUIM_ACERVO; if (A && !A.some(m => m.id === ID)) A.push({ id: ID, nome: titulo, categoria: "Conceitos (SeparaLab)", modelo3d: "original" }); };
  const desregistrar = () => { clearInterval(anima); if (L.CONSTRUTORES) delete L.CONSTRUTORES[ID]; const A = window.LABQUIM_ACERVO; if (A) { const i = A.findIndex(m => m.id === ID); if (i >= 0) A.splice(i, 1); } };
  const msg = ov.querySelector(".m3d-msg");
  ov.querySelector(".m3d-rv").onclick = async e => { const b = e.target.closest("[data-v]"); if (!b) return; const modo = b.dataset.v;
    const R = await carregarRV().catch(() => null); if (!R || !L.CONSTRUTORES) { msg.textContent = "Não foi possível carregar a RA/RV agora."; return; }
    cssRV(); registrarRV(); visor.renderer.setAnimationLoop(null); const volta = () => { clearInterval(anima); visor.renderer.setAnimationLoop(reduz() ? q0 : visor.quadro); };
    try { if (modo === "ra") await R.iniciarWebXR(ID, volta); else await R.iniciarRV([ID], ID, modo, volta); } catch (er) { msg.textContent = "A RA/RV não iniciou: " + (er.message || er); volta(); } };
  carregarRV().then(async R => { if (await R.suportaXR("immersive-ar")) ov.querySelector("[data-v=ra]").hidden = false; if (await R.suportaXR("immersive-vr")) ov.querySelector("[data-v=xr]").hidden = false; }).catch(() => {});
  const fechar = () => { desregistrar(); visor.destruir(); ov.remove(); document.removeEventListener("keydown", tecla); volta && volta.focus(); };
  const volta = document.activeElement, tecla = e => { if (e.key === "Escape" && document.body.contains(ov)) fechar(); };
  ov.querySelector("[data-f]").onclick = fechar; ov.onclick = e => { if (e.target === ov) fechar(); }; document.addEventListener("keydown", tecla); ov.querySelector("[data-f]").focus();
}
export const temCena = nome => !!CENAS[nome];
export { malha, agua, gelo, vidroCopo, copo, bolhas, fumaca, cuboGelo, particulas, std, fis, V, ciclo, entre, prego, madeira, balao };
