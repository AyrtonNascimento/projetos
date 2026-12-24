/* SeparaLab 360° · MixBuilder em 3D: cada material da prateleira aparece como o encontramos no dia a dia
   (garrafa de água, saleiro, açucareiro, garrafa de óleo, monte de areia, caixa de leite, tubo de coleta…)
   ou, nos reagentes só virtuais, no frasco de laboratório com rótulo de perigo. Usa o mesmo motor de
   miniaturas da Central Matéria (um renderizador para todas as imagens). */
import * as THREE from "three";
import { malha, agua, gelo, vidroCopo, copo, fumaca, cuboGelo, std, fis, V } from "./materia3d.js?v=20261224d";

const R2 = Math.PI * 2;
function tex(w, h, desenha){ const c = document.createElement("canvas"); c.width = w; c.height = h; desenha(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
/* rótulo de embalagem: faixa colorida com nome (sem marcas reais) */
function rotulo(txt, fundo, cor = "#fff", sub = "", faixa = null){
  return tex(512, 256, (g, w, h) => { g.fillStyle = fundo; g.fillRect(0, 0, w, h); if (faixa) { g.fillStyle = faixa; g.fillRect(0, h * .72, w, h * .28); }
    g.fillStyle = cor; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 74px system-ui, sans-serif"; g.fillText(txt, w / 4, h * .4); g.fillText(txt, w * .75, h * .4);
    if (sub) { g.font = "600 34px system-ui, sans-serif"; g.fillText(sub, w / 4, h * .86); g.fillText(sub, w * .75, h * .86); } });
}
const plast = (c, o = 1) => fis({ color: c, roughness: .35, clearcoat: .4, transparent: o < 1, opacity: o });
const transp = (c = 0xffffff, o = .25) => fis({ color: c, transparent: true, opacity: o, roughness: .03, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
const lathe = (pts, m, seg = 64) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), m);
function cilRot(r, h, y, t, op = {}){ const m = std({ map: t, roughness: .5, ...op }); const o = malha(new THREE.CylinderGeometry(r, r, h, 56, 1, true), m, 0, y, 0); return o; }

/* ---------- embalagens básicas ---------- */
function garrafa({ r = .032, h = .2, liq = 0x9ad9f5, nivel = .85, opLiq = .45, corpo = transp(0xdff3ff, .22), tampa = 0x2b7bd6, rot = null, gargalo = .35 }){
  const g = new THREE.Group(), hp = h * (1 - gargalo), pts = [[0, 0], [r * .92, 0], [r, r * .12], [r, hp], [r * .95, hp + h * .05], [r * .42, hp + h * .22], [r * .36, h * .94], [r * .36, h]];
  g.add(lathe(pts, corpo));
  if (nivel > 0) { const hl = Math.min(hp * nivel / .85, h * .9), lp = pts.filter(([, y]) => y < hl).map(([a, y]) => [a * .96, y]); lp.push([lp[lp.length - 1][0], hl], [0, hl]); g.add(lathe(lp, fis({ color: liq, transparent: true, opacity: opLiq, roughness: .03, clearcoat: 1, depthWrite: false })));
  }
  g.add(malha(new THREE.CylinderGeometry(r * .42, r * .42, h * .06, 32), plast(tampa), 0, h + h * .03, 0));
  if (rot) g.add(cilRot(r * 1.004, h * .28, hp * .5, rot));
  return g;
}
function pote({ r = .04, h = .07, corpo = transp(0xe8f4fb, .28), tampa = null, cont = null, nivel = .7 }){
  const g = new THREE.Group(); g.add(malha(new THREE.CylinderGeometry(r, r * .96, h, 56, 1, true), corpo, 0, h / 2, 0), malha(new THREE.CylinderGeometry(r * .96, r * .96, .003, 56), corpo, 0, .0015, 0));
  if (cont) g.add(malha(new THREE.CylinderGeometry(r * .94, r * .92, h * nivel, 56), cont, 0, h * nivel / 2 + .002, 0));
  if (tampa !== null) g.add(malha(new THREE.CylinderGeometry(r * 1.04, r * 1.04, h * .14, 56), plast(tampa), 0, h + h * .07, 0));
  return g;
}
function monte(map, r = .06, h = .035, cor = 0xffffff){ const geo = new THREE.ConeGeometry(r, h, 64, 6); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = (y + h / 2) / h; p.setY(i, y - Math.sin(k * Math.PI) * h * .12); } geo.computeVertexNormals();
  const m = malha(geo, std({ map, color: cor, roughness: .95 }), 0, h / 2, 0); return m; }
function graoTex(base, cores, n = 2400){ return tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = cores[i % cores.length]; const s = 1 + Math.random() * 2.2; g.fillRect(Math.random() * w, Math.random() * h, s, s); } }); }
function espalhar(n, geo, mat, R, y0, alt, rot = true, esc = [.7, 1.3]){ const im = new THREE.InstancedMesh(geo, mat, n), d = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const a = Math.random() * R2, rr = Math.sqrt(Math.random()) * R; d.position.set(Math.cos(a) * rr, y0 + Math.random() * alt * (1 - rr / R * .6), Math.sin(a) * rr); if (rot) d.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); d.scale.setScalar(esc[0] + Math.random() * (esc[1] - esc[0])); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
  return im; }
function tigela(r = .06, cor = 0xf4efe6){ return lathe([[0, 0], [r * .45, 0], [r * .5, .003], [r * .9, r * .35], [r, r * .55], [r * .97, r * .56], [r * .87, r * .36], [r * .45, .006], [0, .006]], fis({ color: cor, roughness: .25, clearcoat: .8, side: THREE.DoubleSide })); }
function frascoReagente(txt, corConteudo, ambar = false, perigo = "", formaSolida = true){
  const g = new THREE.Group(), r = .028, h = .085, vid = ambar ? fis({ color: 0x8a4a12, transparent: true, opacity: .72, roughness: .05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }) : transp(0xeef7fb, .3);
  g.add(lathe([[0, 0], [r, 0], [r, h], [r * .7, h + .012], [r * .5, h + .016], [r * .5, h + .022]], vid));
  const cont = formaSolida ? std({ map: graoTex("#" + new THREE.Color(corConteudo).getHexString(), ["#ffffff55", "#00000033"], 3000), roughness: .9 }) : fis({ color: corConteudo, transparent: true, opacity: .55, roughness: .05, depthWrite: false });
  g.add(malha(new THREE.CylinderGeometry(r * .95, r * .95, h * .55, 48), cont, 0, h * .28, 0));
  g.add(malha(new THREE.CylinderGeometry(r * .56, r * .56, .016, 32), plast(0x1e1e22), 0, h + .028, 0));
  const t = tex(512, 256, (c, w, hh) => { c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, w, hh); c.fillStyle = "#1c2733"; c.font = "800 50px system-ui"; c.textAlign = "center"; c.fillText(txt, w / 4, 86); c.fillText(txt, w * .75, 86);
    if (perigo) { [w / 4, w * .75].forEach(x => { c.save(); c.translate(x, 170); c.rotate(Math.PI / 4); c.fillStyle = "#fff"; c.strokeStyle = "#d21f1f"; c.lineWidth = 10; c.fillRect(-42, -42, 84, 84); c.strokeRect(-42, -42, 84, 84); c.restore(); c.fillStyle = "#111"; c.font = "900 54px system-ui"; c.fillText(perigo, x, 190); }); } });
  g.add(cilRot(r * 1.006, h * .5, h * .52, t)); return g;
}
function cilindroGas(cor, txt){
  const g = new THREE.Group(), r = .045, h = .34, corpo = std({ color: 0xdfe3e6, metalness: .55, roughness: .35 }), ombro = std({ color: cor, metalness: .3, roughness: .4 });
  g.add(lathe([[0, 0], [r * .9, 0], [r, .01], [r, h * .8]], corpo), lathe([[r, h * .8], [r * .9, h * .9], [r * .45, h * .97], [r * .2, h]], ombro));
  g.add(malha(new THREE.CylinderGeometry(.009, .011, .03, 20), std({ color: 0xc9a24a, metalness: 1, roughness: .25 }), 0, h + .015, 0), malha(new THREE.TorusGeometry(.014, .004, 10, 24), std({ color: 0x2a2a2a, roughness: .6 }), 0, h + .035, 0));
  const t = tex(512, 128, (c, w, hh) => { c.fillStyle = "#dfe3e6"; c.fillRect(0, 0, w, hh); c.fillStyle = "#1b2a38"; c.font = "800 64px system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, w / 4, hh / 2); c.fillText(txt, w * .75, hh / 2); });
  g.add(cilRot(r * 1.004, .05, h * .55, t, { metalness: .4 })); return g;
}
const oscila = g => t => { g.rotation.y = Math.sin(t * .6) * .5; };

/* ---------- uma embalagem por material ---------- */
export const EMBALAGENS = {
  agua: () => { const g = garrafa({ rot: rotulo("ÁGUA", "#2f86de", "#fff", "mineral 500 mL", "#1c5fae") }); return { g, tick: oscila(g) }; },
  gelo: () => { const g = new THREE.Group(); g.add(tigela(.07, 0xd9ecf6)); const im = espalhar(9, new THREE.BoxGeometry(.026, .026, .026), gelo(), .04, .022, .02, true, [.85, 1.1]); g.add(im); return { g, tick: oscila(g), vista: [.3, .95, 1] }; },
  vapor: () => { const g = new THREE.Group(), ch = lathe([[0, 0], [.055, 0], [.06, .01], [.062, .06], [.05, .085], [.02, .095], [0, .097]], std({ color: 0xc4c9ce, metalness: .9, roughness: .25 }));
    const bico = malha(new THREE.CylinderGeometry(.006, .012, .07, 20), std({ color: 0xc4c9ce, metalness: .9, roughness: .25 }), .07, .07, 0); bico.rotation.z = -Math.PI / 3.2;
    const al = malha(new THREE.TorusGeometry(.035, .006, 12, 32, Math.PI), plast(0x222222), 0, .1, 0); const fu = fumaca(12, .1, .09); fu.position.x = .1; g.add(ch, bico, al, fu); return { g, tick: t => fu.userData.mover(t) }; },
  sal: () => { const g = new THREE.Group(), c = lathe([[0, 0], [.022, 0], [.024, .004], [.024, .07], [.02, .08], [0, .08]], transp(0xf2f6f8, .3)); g.add(c);
    g.add(malha(new THREE.CylinderGeometry(.0225, .0225, .05, 40), std({ map: graoTex("#f7f7f4", ["#ffffff", "#e3e6e8", "#d6dadd"]), roughness: .7 }), 0, .027, 0));
    const tp = lathe([[0, .078], [.021, .078], [.0215, .085], [.017, .096], [0, .098]], std({ color: 0xcfd3d6, metalness: 1, roughness: .2 })); g.add(tp); return { g, tick: oscila(g) }; },
  acucar: () => { const g = new THREE.Group(); g.add(pote({ r: .042, h: .06, corpo: fis({ color: 0xffffff, roughness: .2, clearcoat: 1 }), cont: null }));
    g.add(monte(graoTex("#fbf8ee", ["#ffffff", "#efe7d0", "#ffffff"]), .04, .02).translateY(.045)); const im = espalhar(5, new THREE.BoxGeometry(.012, .012, .012), fis({ color: 0xffffff, roughness: .6 }), .03, .06, .006, true); g.add(im); return { g, tick: oscila(g), vista: [.3, .9, 1] }; },
  oleo: () => { const g = garrafa({ r: .034, h: .22, liq: 0xe7b829, opLiq: .78, nivel: .9, tampa: 0xe2a400, corpo: transp(0xfff6d6, .2), rot: rotulo("ÓLEO", "#f2b705", "#5b3400", "de soja 900 mL", "#2f8f3a") }); return { g, tick: oscila(g) }; },
  etanol: () => { const g = garrafa({ r: .036, h: .2, liq: 0xffffff, opLiq: .15, nivel: .8, tampa: 0xd32f2f, corpo: fis({ color: 0xf5f5f5, roughness: .4, clearcoat: .3 }), rot: rotulo("ÁLCOOL", "#ffffff", "#c62828", "etílico 70% · INFLAMÁVEL", "#ffe1e1") }); return { g, tick: oscila(g) }; },
  areia: () => { const g = new THREE.Group(); g.add(monte(graoTex("#d9b77c", ["#c79a55", "#ead3a2", "#a9824a", "#f3e2bb"]), .07, .045)); const p = espalhar(10, new THREE.DodecahedronGeometry(.003, 0), std({ color: 0x9d8a6e, roughness: .9, flatShading: true }), .07, .002, .002); g.add(p); return { g, tick: oscila(g) }; },
  argila: () => { const g = new THREE.Group(), b = malha(new THREE.BoxGeometry(.09, .045, .06, 8, 4, 6), std({ map: graoTex("#9a5a35", ["#8a4c2b", "#a8673f", "#7c4426"], 900), roughness: .75 }), 0, .0225, 0);
    const p = b.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + (Math.random() - .5) * .04), p.getY(i), p.getZ(i) * (1 + (Math.random() - .5) * .04)); b.geometry.computeVertexNormals(); g.add(b); return { g, tick: oscila(g) }; },
  serragem: () => { const g = new THREE.Group(); g.add(monte(graoTex("#d8a76a", ["#c08a4a", "#e8c08a", "#a8723a"]), .07, .04)); const l = espalhar(40, new THREE.BoxGeometry(.006, .0015, .003), std({ color: 0xd9a868, roughness: .9 }), .07, .001, .035); g.add(l); return { g, tick: oscila(g) }; },
  ferro: () => { const g = new THREE.Group(); g.add(monte(graoTex("#3a3d42", ["#5b6068", "#24262a", "#7a8088"]), .055, .025)); const ima = new THREE.Group(), mv = std({ color: 0xd62828, roughness: .35, metalness: .2 }), ms = std({ color: 0xc8cdd2, metalness: .9, roughness: .3 });
    ima.add(malha(new THREE.TorusGeometry(.02, .007, 14, 32, Math.PI), mv)); [-1, 1].forEach(s => { ima.add(malha(new THREE.BoxGeometry(.014, .03, .014), mv, s * .02, -.015, 0), malha(new THREE.BoxGeometry(.014, .008, .014), ms, s * .02, -.034, 0)); }); ima.position.set(.07, .06, 0); g.add(ima);
    return { g, tick: t => { ima.position.y = .06 + Math.sin(t * 1.5) * .006; } }; },
  enxofre: () => { const g = new THREE.Group(); g.add(pote({ r: .04, h: .06, cont: std({ map: graoTex("#e8c81f", ["#f5dc3c", "#c9a50f", "#fff07a"]), roughness: .9 }), nivel: .65 })); return { g, tick: oscila(g) }; },
  pedras: () => { const g = new THREE.Group(), m = std({ color: 0x8b8680, roughness: .9, flatShading: true }); for (let i = 0; i < 7; i++) { const p = malha(new THREE.DodecahedronGeometry(.012 + Math.random() * .012, 1), m.clone(), (Math.random() - .5) * .1, .012, (Math.random() - .5) * .07); p.material.color.offsetHSL(0, 0, (Math.random() - .5) * .15); p.scale.set(1.2, .75, 1); p.rotation.set(Math.random(), Math.random(), 0); g.add(p); } return { g, tick: oscila(g) }; },
  feijao: () => { const g = new THREE.Group(); g.add(tigela(.065)); const geo = new THREE.SphereGeometry(.0055, 14, 10); geo.scale(1.5, .8, 1); g.add(espalhar(90, geo, fis({ color: 0x6b2a1e, roughness: .3, clearcoat: .7 }), .045, .016, .02, true, [.85, 1.1])); return { g, tick: oscila(g), vista: [.3, .9, 1] }; },
  casca: () => { const g = new THREE.Group(); g.add(monte(graoTex("#d9c27a", ["#c7ab5c", "#eedc9c", "#a88f45"]), .065, .03)); const f = new THREE.CylinderGeometry(.0008, .0008, .05, 5); g.add(espalhar(40, f, std({ color: 0xe0c46c, roughness: .8 }), .06, .01, .03)); return { g, tick: oscila(g) }; },
  pigmento: () => { const g = new THREE.Group(), tb = new THREE.Group(); tb.add(lathe([[0, 0], [.009, .002], [.011, .01], [.011, .1], [.012, .102]], transp(0xeef7fb, .3)), malha(new THREE.CylinderGeometry(.0102, .0102, .06, 24), fis({ color: 0x1f7a2a, transparent: true, opacity: .8, roughness: .1, depthWrite: false }), 0, .035, 0)); tb.position.x = -.03; g.add(tb);
    const fo = new THREE.Shape(); fo.moveTo(0, 0); fo.quadraticCurveTo(.02, .02, 0, .06); fo.quadraticCurveTo(-.02, .02, 0, 0); const fg = new THREE.ShapeGeometry(fo, 12), fm = std({ color: 0x2e8b3a, roughness: .6, side: THREE.DoubleSide });
    [[.03, .002, .01, -1.2], [.045, .002, -.015, -1.5], [.02, .003, -.02, -1.4]].forEach(([x, y, z, rx]) => { const f = malha(fg, fm, x, y, z); f.rotation.set(rx, Math.random(), 0); g.add(f); }); return { g, tick: oscila(g) }; },
  carvao: () => { const g = new THREE.Group(), m = std({ color: 0x1c1c1e, roughness: .85, metalness: .1, flatShading: true }); for (let i = 0; i < 8; i++) { const p = malha(new THREE.DodecahedronGeometry(.012 + Math.random() * .008, 0), m, (Math.random() - .5) * .09, .01, (Math.random() - .5) * .06); p.scale.set(1.4, .8, 1); p.rotation.set(Math.random() * 3, Math.random() * 3, 0); g.add(p); } g.add(monte(graoTex("#18181a", ["#2c2c30", "#0c0c0e"]), .04, .012).translateX(.05)); return { g, tick: oscila(g) }; },
  leite: () => { const g = new THREE.Group(), t = tex(512, 256, (c, w, h) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); c.fillStyle = "#1e63c4"; c.fillRect(0, h * .62, w, h * .38); c.fillStyle = "#1e63c4"; c.font = "900 80px system-ui"; c.textAlign = "center"; c.fillText("LEITE", w / 2, h * .38); c.fillStyle = "#fff"; c.font = "700 40px system-ui"; c.fillText("integral 1 L", w / 2, h * .83); });
    const mt = std({ map: t, roughness: .55 }), mb = std({ color: 0xffffff, roughness: .55 }); g.add(malha(new THREE.BoxGeometry(.07, .19, .07), [mb, mb, mb, mb, mt, mt], 0, .095, 0));
    const top = malha(new THREE.CylinderGeometry(.0, .05, .03, 4, 1), mb, 0, .205, 0); top.rotation.y = Math.PI / 4; top.scale.set(1, 1, .02); g.add(top, malha(new THREE.CylinderGeometry(.01, .01, .01, 24), plast(0x1e63c4), .015, .196, .02)); return { g, tick: oscila(g) }; },
  sangue: () => { const g = new THREE.Group(), tb = new THREE.Group(); tb.add(lathe([[0, 0], [.006, .001], [.008, .006], [.008, .1]], transp(0xf3f8fb, .35)), malha(new THREE.CylinderGeometry(.0075, .0075, .06, 24), fis({ color: 0x7a0b12, roughness: .2, clearcoat: .6 }), 0, .033, 0), malha(new THREE.CylinderGeometry(.0095, .0095, .022, 24), plast(0x7b3fb5), 0, .108, 0));
    const et = tex(256, 128, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#222"; for (let i = 0; i < 30; i++) c.fillRect(20 + i * 7, 20, Math.random() < .5 ? 2 : 4, 50); c.font = "700 28px system-ui"; c.fillText("EDTA", 60, 108); }); tb.add(cilRot(.0081, .045, .06, et));
    tb.rotation.z = .15; g.add(tb); const st = new THREE.Group(), ms = plast(0xe9eef2); st.add(malha(new THREE.BoxGeometry(.06, .006, .03), ms, 0, .003, 0), malha(new THREE.BoxGeometry(.06, .006, .03), ms, 0, .05, 0)); st.position.x = .045; g.add(st); return { g, tick: oscila(g) }; },
  hexano: () => { const g = frascoReagente("HEXANO", 0xf4fbff, false, "🔥", false); return { g, tick: oscila(g) }; },
  acetona: () => { const g = frascoReagente("ACETONA", 0xf4fbff, false, "🔥", false); return { g, tick: oscila(g) }; },
  iodo: () => { const g = frascoReagente("IODO", 0x3d1f4f, true, "!"); return { g, tick: oscila(g) }; },
  naftaleno: () => { const g = new THREE.Group(); g.add(espalhar(12, new THREE.SphereGeometry(.009, 20, 16), fis({ color: 0xfbfbf6, roughness: .5, sheen: .3 }), .045, .009, .008, false, [.9, 1.1])); g.add(frascoReagente("NAFTALENO", 0xf7f7f2, false, "!").translateX(.07)); return { g, tick: oscila(g) }; },
  kno3: () => { const g = frascoReagente("KNO₃", 0xf5f5f2, false, "O"); return { g, tick: oscila(g) }; },
  cuso4: () => { const g = new THREE.Group(); g.add(frascoReagente("CuSO₄", 0x1d6fd1, false, "!")); g.add(espalhar(8, new THREE.OctahedronGeometry(.007, 0), fis({ color: 0x1b74e4, roughness: .1, clearcoat: 1, transparent: true, opacity: .9 }), .03, .004, .004).translateX(.06)); return { g, tick: oscila(g) }; },
  cana: () => { const g = new THREE.Group(), casca = std({ map: graoTex("#9fb04a", ["#b9c45c", "#7f8f34", "#c8b95a"], 1800), roughness: .6 }), no = std({ color: 0x6f7a2c, roughness: .7 }), miolo = std({ color: 0xf1ead0, roughness: .9 });
    [[-.03, 0, .9], [0, .02, -.3], [.03, -.01, .4]].forEach(([x, z, ry]) => { const t = new THREE.Group(); t.add(malha(new THREE.CylinderGeometry(.011, .012, .16, 24), casca, 0, 0, 0)); for (let k = -1; k <= 1; k++) t.add(malha(new THREE.TorusGeometry(.0115, .0022, 8, 24), no, 0, k * .055, 0).rotateX(Math.PI / 2)); t.add(malha(new THREE.CircleGeometry(.0105, 24), miolo, 0, .0801, 0).rotateX(-Math.PI / 2)); t.rotation.set(0, ry, Math.PI / 2); t.position.set(x, .013, z); g.add(t); });
    return { g, tick: oscila(g) }; },
  benzoico: () => { const g = new THREE.Group(); g.add(frascoReagente("ác. benzoico", 0xf3efe2, false, "!")); g.add(monte(graoTex("#efe9d6", ["#d8cfae", "#8a7f66", "#e6d36a"], 2600), .03, .012).translateX(.065)); return { g, tick: oscila(g) }; },
  gasolina: () => { const g = frascoReagente("GASOLINA", 0xf3d36a, false, "🔥", false); return { g, tick: oscila(g) }; },
  refri: () => { const g = garrafa({ r: .036, h: .23, liq: 0x4a1f0c, opLiq: .9, nivel: .88, tampa: 0xc62828, corpo: transp(0xe8f4ff, .18), rot: rotulo("REFRI", "#c62828", "#fff", "cola · contém cafeína", "#ffd54a") }); return { g, tick: oscila(g) }; },
  amido: () => { const g = frascoReagente("AMIDO", 0xfbfaf4, false, "", true); return { g, tick: oscila(g) }; },
  folhas: () => { const g = new THREE.Group(), m = std({ color: 0x2f8a3a, roughness: .6, side: THREE.DoubleSide }), n = std({ color: 0x1f6a2a, roughness: .7 }); for (let i = 0; i < 4; i++) { const f = new THREE.Group(), l = malha(new THREE.SphereGeometry(.05, 20, 10), m, 0, 0, 0); l.scale.set(.55, .06, 1); const nerv = malha(new THREE.CylinderGeometry(.0015, .0015, .1, 6), n, 0, .004, 0); nerv.rotation.x = Math.PI / 2; f.add(l, nerv); f.position.set((i - 1.5) * .03, .01 + i * .012, (i % 2) * .02); f.rotation.set(.2 * i, i * .9, .15); g.add(f); } return { g, tick: oscila(g) }; },
  dna: () => { const g = new THREE.Group(), sup = std({ color: 0x2f6fd6, roughness: .5 }); g.add(malha(new THREE.BoxGeometry(.11, .012, .035), sup, 0, .006, 0)); [0xf2b705, 0x2fae5a, 0xd23c3c, 0x8e5bd8].forEach((c, i) => { const t = new THREE.Group(), cor = fis({ color: 0xffffff, transparent: true, opacity: .55, roughness: .2 }); t.add(malha(new THREE.CylinderGeometry(.007, .007, .03, 16), cor, 0, .03, 0), malha(new THREE.ConeGeometry(.007, .014, 16), cor, 0, .008, 0), malha(new THREE.CylinderGeometry(.0075, .0075, .004, 16), std({ color: c, roughness: .4 }), 0, .047, 0), malha(new THREE.CylinderGeometry(.0055, .004, .014, 16), fis({ color: 0x3949ab, transparent: true, opacity: .6 }), 0, .014, 0)); t.position.set(-.039 + i * .026, .004, 0); g.add(t); }); return { g, tick: oscila(g) }; },
  morango: () => { const g = new THREE.Group(); g.add(tigela(.06, 0xffffff)); const verm = std({ color: 0xd8232f, roughness: .35 }), dentro = std({ color: 0xf6a6a8, roughness: .6 }), folha = std({ color: 0x3f9a3a, roughness: .6 });
    for (let i = 0; i < 5; i++) { const f = new THREE.Group(), geo = new THREE.SphereGeometry(.011, 20, 14); geo.scale(1, 1.25, 1); const c = malha(geo, verm, 0, 0, 0); f.add(c); const t = malha(new THREE.CylinderGeometry(.0105, .0105, .0015, 20), dentro, 0, 0, 0); t.rotation.x = Math.PI / 2; t.position.z = .0005; if (i > 1) { c.scale.z = .45; f.add(t); }
      const cp = malha(new THREE.ConeGeometry(.007, .004, 6), folha, 0, .014, 0); f.add(cp); const a = i * 1.3; f.position.set(Math.cos(a) * .025, .03, Math.sin(a) * .022); f.rotation.set(i > 1 ? -1.2 : .3, a, .2); g.add(f); }
    return { g, tick: oscila(g) }; },
  cafe: () => { const g = new THREE.Group(); g.add(tigela(.065, 0xe9e1d2)); const geo = new THREE.SphereGeometry(.0065, 14, 10); geo.scale(1.25, .7, 1); g.add(espalhar(60, geo, std({ color: 0x9fae6a, roughness: .55 }), .045, .016, .02, true, [.85, 1.15])); return { g, tick: oscila(g) }; },
  cabos: () => { const g = new THREE.Group(), cu = std({ color: 0xc8703a, metalness: 1, roughness: .3 }), capa = [0x2b2f36, 0x1f5fbf, 0xd23c3c, 0x2fa35a];
    for (let i = 0; i < 9; i++) { const f = new THREE.Group(), L = .018 + Math.random() * .016; f.add(malha(new THREE.CylinderGeometry(.0042, .0042, L, 16), std({ color: capa[i % 4], roughness: .55 }), 0, 0, 0)); f.add(malha(new THREE.CylinderGeometry(.002, .002, L + .006, 10), cu, 0, 0, 0)); f.position.set((Math.random() - .5) * .08, .006 + Math.random() * .008, (Math.random() - .5) * .06); f.rotation.set(Math.PI / 2, Math.random() * 6, Math.random()); g.add(f); }
    for (let i = 0; i < 14; i++) { const o = malha(new THREE.CylinderGeometry(.0011, .0011, .008 + Math.random() * .008, 6), cu, (Math.random() - .5) * .09, .002, (Math.random() - .5) * .07); o.rotation.set(Math.PI / 2, 0, Math.random() * 6); g.add(o); }
    return { g, tick: oscila(g) }; },
  coagulante: () => { const g = new THREE.Group(); g.add(frascoReagente("Al₂(SO₄)₃", 0xf5f5f2, false, "!")); g.add(monte(graoTex("#f4f4f0", ["#e2e2dc", "#ffffff"], 2200), .03, .012).translateX(.065)); return { g, tick: oscila(g) }; },
  zeolita: () => { const g = new THREE.Group(); g.add(tigela(.065, 0xe9e1d2)); g.add(espalhar(80, new THREE.SphereGeometry(.0042, 14, 10), std({ color: 0xd9c9a3, roughness: .8 }), .045, .016, .02, true, [.85, 1.15])); return { g, tick: oscila(g) }; },
  laranja: () => { const g = new THREE.Group(), casca = std({ map: graoTex("#f08a12", ["#f59a2a", "#e07a0a", "#f7b04a"], 3000), roughness: .55 }), polpa = std({ color: 0xf7c04a, roughness: .7 }), branco = std({ color: 0xfbf3df, roughness: .9 });
    const meia = malha(new THREE.SphereGeometry(.035, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), casca, -.03, 0, 0); meia.rotation.x = Math.PI; meia.position.y = .035; g.add(meia);
    const face = malha(new THREE.CircleGeometry(.033, 40), polpa, -.03, .0352, 0); face.rotation.x = -Math.PI / 2; g.add(face); g.add(malha(new THREE.CircleGeometry(.006, 16), branco, -.03, .0356, 0).rotateX(-Math.PI / 2));
    for (let k = 0; k < 9; k++) { const gm = malha(new THREE.BoxGeometry(.0012, .0003, .03), branco, -.03, .0354, 0); gm.rotation.y = k / 9 * Math.PI; g.add(gm); }
    for (let k = 0; k < 4; k++) { const c = malha(new THREE.CylinderGeometry(.03, .03, .012, 20, 1, true, 0, 1.4), std({ color: 0xf08a12, roughness: .55, side: THREE.DoubleSide }), .04 + (k % 2) * .02, .006 + k * .004, (k - 1.5) * .015); c.rotation.set(Math.PI / 2, 0, k); c.scale.set(.6, .6, .6); g.add(c); }
    return { g, tick: oscila(g) }; },
  cha: () => { const g = new THREE.Group(), cx = new THREE.Group(); cx.add(malha(new THREE.BoxGeometry(.07, .05, .028), std({ color: 0x2f7d4a, roughness: .6 }), 0, .025, 0));
    const t = tex(256, 128, (c, w, h) => { c.fillStyle = "#2f7d4a"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "800 40px system-ui"; c.textAlign = "center"; c.fillText("CHÁ", w / 2, 58); c.font = "26px system-ui"; c.fillText("camomila", w / 2, 98); });
    const f = malha(new THREE.PlaneGeometry(.068, .048), std({ map: t, roughness: .6 }), 0, .025, .0142); cx.add(f); cx.position.x = -.035; g.add(cx);
    const sache = malha(new THREE.BoxGeometry(.032, .04, .005), fis({ color: 0xf5efe0, roughness: .9, transparent: true, opacity: .92 }), .035, .003, 0); sache.rotation.x = -Math.PI / 2; g.add(sache);
    g.add(espalhar(26, new THREE.BoxGeometry(.003, .0008, .002), std({ color: 0xb59a3a, roughness: .9 }), .012, .0055, .0005).translateX(.035));
    g.add(malha(new THREE.BoxGeometry(.012, .001, .014), std({ color: 0xe8d35a }), .07, .001, .0)); return { g, tick: oscila(g) }; },
  sementes: () => { const g = new THREE.Group(); g.add(tigela(.065, 0xe9e1d2)); const geo = new THREE.SphereGeometry(.006, 14, 10); geo.scale(1.6, .9, 1); g.add(espalhar(70, geo, std({ color: 0xd9b27a, roughness: .55 }), .045, .016, .018, true, [.8, 1.15])); return { g, tick: oscila(g) }; },
  ouro: () => { const g = new THREE.Group(), tb = new THREE.Group(); tb.add(lathe([[0, 0], [.012, 0], [.013, .002], [.013, .05], [.011, .055]], transp(0xeef7fb, .3)), malha(new THREE.CylinderGeometry(.0122, .0122, .012, 32), std({ map: graoTex("#d4a017", ["#ffd84a", "#b8860b", "#fff1a0"]), metalness: 1, roughness: .35 }), 0, .007, 0), malha(new THREE.CylinderGeometry(.0135, .0135, .012, 32), plast(0x222222), 0, .061, 0)); g.add(tb);
    g.add(espalhar(14, new THREE.DodecahedronGeometry(.0025, 0), std({ color: 0xe6b422, metalness: 1, roughness: .3 }), .025, .0015, .001).translateX(.04)); return { g, tick: oscila(g) }; },
  ar: () => { const g = cilindroGas(0x9aa5ad, "AR"); return { g, tick: oscila(g) }; },
  n2: () => { const g = cilindroGas(0x111111, "N₂"); return { g, tick: oscila(g) }; },
  o2: () => { const g = cilindroGas(0xffffff, "O₂"); return { g, tick: oscila(g) }; },
  co2: () => { const g = cilindroGas(0x7d8a94, "CO₂"); return { g, tick: oscila(g) }; },
  pet: () => { const g = new THREE.Group(), cores = [0x7fc8f8, 0x8ee0a8, 0xf2f2f2]; g.add(malha(new THREE.CylinderGeometry(.065, .062, .004, 48), plast(0x444b52), 0, .002, 0)); cores.forEach((c, i) => { const im = espalhar(18, new THREE.BoxGeometry(.012, .0012, .009), fis({ color: c, transparent: true, opacity: .75, roughness: .1, clearcoat: 1 }), .05, .006, .012); im.position.x = (i - 1) * .01; g.add(im); }); return { g, tick: oscila(g), vista: [.3, .9, 1] }; },
  pp: () => { const g = new THREE.Group(), cores = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xffffff]; for (let i = 0; i < 9; i++) { const t = malha(new THREE.CylinderGeometry(.014, .014, .01, 32, 1, true), plast(cores[i % 5]), (i % 3 - 1) * .032, .005 + Math.floor(i / 3) * .002, (Math.floor(i / 3) - 1) * .03); t.add(malha(new THREE.CircleGeometry(.014, 32), plast(cores[i % 5]), 0, .005, 0).rotateX(-Math.PI / 2)); g.add(t); } return { g, tick: oscila(g) }; },
  aluminio: () => { const g = new THREE.Group(), m = std({ color: 0xd8dde2, metalness: 1, roughness: .28, side: THREE.DoubleSide }); for (let i = 0; i < 10; i++) { const geo = new THREE.PlaneGeometry(.025, .02, 4, 3), p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, (Math.random() - .5) * .006); geo.computeVertexNormals(); const o = malha(geo, m, (Math.random() - .5) * .08, .006 + Math.random() * .01, (Math.random() - .5) * .06); o.rotation.set(-1.3 + Math.random() * .6, Math.random() * 6, 0); g.add(o); }
    const lata = malha(new THREE.CylinderGeometry(.022, .022, .07, 40, 1, true), m, .07, .035, 0); g.add(lata); return { g, tick: oscila(g) }; },
  vidro: () => { const g = new THREE.Group(), m = fis({ color: 0x9fd8b8, transparent: true, opacity: .55, roughness: .02, clearcoat: 1, side: THREE.DoubleSide }); for (let i = 0; i < 9; i++) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(.02 + Math.random() * .01, .004); sh.lineTo(.012, .022 + Math.random() * .008); sh.lineTo(-.004, .012); const o = malha(new THREE.ExtrudeGeometry(sh, { depth: .002, bevelEnabled: false }), m, (Math.random() - .5) * .09, .002, (Math.random() - .5) * .06); o.rotation.set(-Math.PI / 2 + (Math.random() - .5) * .4, 0, Math.random() * 6); g.add(o); } return { g, tick: oscila(g) }; }
};
export const temEmbalagem = id => !!EMBALAGENS[id];
