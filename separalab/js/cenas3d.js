/* SeparaLab 360° · cenas 3D animadas de cada processo de separação, passo a passo.
   As vidrarias e os equipamentos são os modelos do LABQUIM em tamanho real (vidrariasequipamentos);
   líquidos, grãos, chamas, vapores e fluxos são animados aqui. Cada passo traz o que acontece e por quê.
   Uma cena é: { titulo, passos: [[título, conceito, duração (s), f(k)]], tick(t) }.
   f(k) define o estado ABSOLUTO do passo para k de 0 a 1 (os passos anteriores são aplicados com k = 1),
   então dá para pular, voltar e repetir sem reconstruir nada. */
import * as THREE from "three";
import { graos, vapor, matLiquido } from "./bequer3d.js?v=20261224d";

const PI = Math.PI, V3 = THREE.Vector3;
export const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));   // sub-intervalo de k
const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

/* perfis (raio, altura) das vidrarias do LABQUIM, para os líquidos seguirem a parede de vidro */
export const PERFIS = {
  bequer: [[0, 0], [0.031, 0], [0.034, 0.004], [0.034, 0.09]],
  erlenmeyer: [[0, 0], [0.038, 0], [0.041, 0.004], [0.041, 0.009], [0.015, 0.095], [0.013, 0.1], [0.013, 0.135]],
  proveta: [[0, 0.006], [0.014, 0.006], [0.014, 0.26]],
  tubo: (() => { const r = 0.008, p = []; for (let i = 0; i <= 10; i++) { const t = -PI / 2 + PI / 2 * i / 10; p.push([r * Math.cos(t), r + r * Math.sin(t)]); } p.push([r, 0.15]); return p; })(),
  capsula: [[0, 0.003], [0.018, 0.003], [0.037, 0.019], [0.043, 0.028]],
  kitassato: [[0, 0], [0.038, 0], [0.041, 0.004], [0.041, 0.009], [0.015, 0.095], [0.013, 0.1], [0.013, 0.135]].map(([r, y]) => [r * 1.15, y * 1.15])
};

/* ---------- caixa de ferramentas de uma cena ---------- */
export function kit(L){
  const { base } = L, g = new THREE.Group(), anims = [], S = {};
  const add = o => { g.add(o); return o; };
  const peca = (id, x = 0, y = 0, z = 0, { ry = 0, rz = 0, rx = 0, s = 1, op } = {}) => {
    const o = op ? L.assentar(L.peca(id, op), id) : L.construir(id); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); if (id === "suporte") o.userData.semMedida = true; return add(o);
  };
  const tam = o => o.userData.tamanho || { x: .1, y: .1, z: .1 };
  /* recipiente de vidro do LABQUIM vazio + camadas de líquido que mudam (reconstruídas só quando mudam) */
  function vaso(tipo, x = 0, y = 0, z = 0, { s = 1, pai = g } = {}){
    const id = { bequer: "bequer", erlenmeyer: "erlenmeyer", proveta: "proveta", tubo: "tubo-ensaio", capsula: "capsula", kitassato: "kitassato" }[tipo];
    const grp = new THREE.Group(), vidro = L.peca(id, { nivel: 0 }); grp.add(vidro); grp.position.set(x, y, z); grp.scale.setScalar(s); pai.add(grp);
    const pts = PERFIS[tipo], liqs = new THREE.Group(); grp.add(liqs); let chave = "";
    grp.userData.perfil = pts;
    /* camadas: [[h0, h1, cor]] em metros (altura no vidro) */
    grp.camadas = cs => { const k = JSON.stringify(cs.map(c => [Math.round(c[0] * 4000), Math.round(c[1] * 4000), c[2], c[3] ?? .74])); if (k === chave) return; chave = k;
      liqs.children.slice().forEach(o => { liqs.remove(o); o.geometry.dispose(); });
      cs.forEach(([h0, h1, c, o]) => { if (h1 - h0 < .0008) return; const m = base.liquido(pts, h1, c, h0); if (o !== undefined) m.material = base.M.liquido(c, o); liqs.add(m); }); };
    grp.raio = y => { let r = pts[0][0]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][1]) { const [r0, y0] = pts[i - 1], [r1, y1] = pts[i]; return r0 + (r1 - r0) * (y - y0) / ((y1 - y0) || 1); } return pts[pts.length - 1][0]; };
    return grp;
  }
  /* grãos que se movem individualmente (catação, ímã): malha instanciada com posições controladas */
  function lote(id, n, gerar){
    const m = graos(id, n, .01, 0, .001), o = new THREE.Object3D(), P = [...Array(n)].map((_, i) => gerar(i));
    m.mover = f => { for (let i = 0; i < n; i++) { const p = f(i, P[i]); o.position.copy(p.pos); o.rotation.copy(p.rot || P[i].rot || new THREE.Euler()); o.scale.setScalar(p.s ?? P[i].s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; };
    m.P = P; m.mover((i, p) => p); return add(m);
  }
  /* partículas correndo por um caminho (jato de líquido, gotas, vapor, gás nos tubos) */
  /* filete contínuo de líquido: tubo ao longo do caminho que "escorre" até o fim ao ligar, com reflexos correndo */
  let texJato = null;
  function jatoLiquido(curva, { cor, r, vel, op }){
    if (!texJato) { const c = document.createElement("canvas"); c.width = 128; c.height = 16; const x = c.getContext("2d"), gr = x.createLinearGradient(0, 0, 128, 0);
      gr.addColorStop(0, "#ffffff"); gr.addColorStop(.18, "#cfe3ee"); gr.addColorStop(.5, "#ffffff"); gr.addColorStop(.62, "#bcd6e6"); gr.addColorStop(1, "#ffffff"); x.fillStyle = gr; x.fillRect(0, 0, 128, 16);
      texJato = new THREE.CanvasTexture(c); texJato.wrapS = texJato.wrapT = THREE.RepeatWrapping; }
    const comp = curva.getLength(), seg = Math.max(24, Math.round(comp / .004)), rad = 10;
    const geo = new THREE.TubeGeometry(curva, seg, r * 1.15, rad, false), tex = texJato.clone(); tex.needsUpdate = true; tex.repeat.set(Math.max(1, comp / .035), 1);
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: cor, map: tex, transparent: true, opacity: Math.min(.82, op), roughness: .04, clearcoat: 1, clearcoatRoughness: .05, depthWrite: false }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 2; const total = geo.index.count, porSeg = total / seg; let ini = null;
    m.userData.on = false; m.ligar = v => { if (v && !m.userData.on) ini = null; m.userData.on = v; m.visible = v; };
    anims.push(t => { if (!m.userData.on) return; if (ini === null) ini = t; const f = Math.min(1, (t - ini) * vel * 1.6); geo.setDrawRange(0, Math.max(porSeg, Math.round(seg * f) * porSeg)); tex.offset.x = -t * vel * comp / .035 * .9; });
    return add(m);
  }
  function fluxo(pontos, { n = 40, cor = 0x7fc3ff, r = .0016, vel = .6, op = .85, gota = false, jato = !gota && op >= .8 } = {}){
    if (jato) return jatoLiquido(new THREE.CatmullRomCurve3(pontos.map(p => new V3(...p))), { cor, r, vel, op });
    const curva = new THREE.CatmullRomCurve3(pontos.map(p => new V3(...p))), m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: cor, transparent: true, opacity: op, roughness: .05, clearcoat: 1, depthWrite: false }), n);
    const o = new THREE.Object3D(), f0 = [...Array(n)].map((_, i) => i / n); m.visible = false; m.frustumCulled = false;
    m.userData.on = false; m.ligar = v => { m.userData.on = v; m.visible = v; };
    anims.push(t => { if (!m.userData.on) return; f0.forEach((f, i) => { const u = (f + t * vel) % 1; o.position.copy(curva.getPointAt(gota ? u * u : u)); o.scale.setScalar(r * (gota ? .8 + .4 * Math.sin(i) : 1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; });
    return add(m);
  }
  /* rótulo 3D que sempre olha para a câmera */
  function rotulo(txt, x, y, z, { cor = "#0b2e4a", fundo = "rgba(255,255,255,.88)", h = .038 } = {}){
    const c = document.createElement("canvas"), ctx = c.getContext("2d"), fs = 44; ctx.font = `700 ${fs}px system-ui, sans-serif`;
    const w = Math.ceil(ctx.measureText(txt).width) + 36; c.width = w; c.height = fs + 26;
    ctx.font = `700 ${fs}px system-ui, sans-serif`; ctx.fillStyle = fundo; ctx.beginPath(); ctx.roundRect(0, 0, w, c.height, 18); ctx.fill(); ctx.fillStyle = cor; ctx.textBaseline = "middle"; ctx.fillText(txt, 18, c.height / 2 + 2);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false })); s.scale.set(h * w / c.height, h, 1); s.position.set(x, y, z); s.renderOrder = 10; s.visible = false; return add(s);
  }
  const chamas = o => { const l = []; o.traverse(m => { if (m.isMesh && m.material && m.material.emissiveIntensity >= 1.2 && m.material.transparent) l.push(m); }); return v => l.forEach(m => m.visible = v); };
  const caixaM = (w, h, d, c, x, y, z, op = {}) => add(base.caixa(w, h, d, new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...op }), x, y, z));
  const brilho = (o, on, c = 0x553300) => o.traverse(m => { if (m.material && m.material.emissive) { if (!m.userData.mt) { m.material = m.material.clone(); m.userData.mt = 1; } m.material.emissive.set(on ? c : 0); } });
  const efeito = o => { add(o); if (o.userData.anim) anims.push(o.userData.anim); return o; };
  return { L, base, g, anims, S, add, peca, tam, vaso, lote, fluxo, rotulo, chamas, caixaM, brilho, efeito, M: base.M };
}
const mesa = (K, w = .7, d = .4) => { const m = K.add(new THREE.Mesh(new THREE.BoxGeometry(w, .02, d), new THREE.MeshStandardMaterial({ color: 0xf1f3f4, roughness: .5 }))); m.position.y = -.01; m.receiveShadow = true; m.userData.semMedida = true; return m; };
const chapaQ = (K, x, z) => { const c = new THREE.Group(); c.add(K.base.caixa(.16, .03, .16, K.M.plastico(0xeef1f3), 0, 0, 0, .006)); const topo = K.base.cil(.07, .07, .004, new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .4, emissive: 0xff3b10, emissiveIntensity: 0 }), .03); c.add(topo); c.position.set(x, 0, z); K.add(c); c.calor = v => topo.material.emissiveIntensity = v; return c; };

/* ---------- as cenas ---------- */
const C = {};

C.catacao = K => {
  mesa(K); const bandeja = K.caixaM(.26, .012, .18, 0xfafafa, -.05, 0, 0), petri = K.peca("placa-petri", .17, 0, .02), pinca = K.peca("pinca-metalica", .1, .05, .1, { rz: -.3 });
  const feijao = K.lote("feijao", 46, () => ({ pos: new V3(-.05 + (rnd() - .5) * .22, .016, (rnd() - .5) * .14), rot: new THREE.Euler(PI / 2, rnd() * 6, 0), s: .009 }));
  const pedras = K.lote("pedras", 8, i => ({ pos: new V3(-.05 + (rnd() - .5) * .2, .017, (rnd() - .5) * .12), rot: new THREE.Euler(rnd() * 6, rnd() * 6, 0), s: .008 }));
  const destino = i => new V3(.17 + Math.cos(i) * .02, .012, .02 + Math.sin(i) * .02);
  const rF = K.rotulo("feijão", -.05, .07, -.06), rP = K.rotulo("pedrinhas (impureza)", -.05, .09, .05), rS = K.rotulo("fração: pedras", .17, .06, .02);
  const cai = k => feijao.mover((i, p) => ({ pos: new V3(p.pos.x, lerp(.15, p.pos.y, ease(seg(k, i / 60, i / 60 + .3))), p.pos.z) }));
  return { titulo: "Catação: feijão com pedrinhas", passos: [
    ["Espalhar a mistura numa superfície clara", "Numa camada fina e sobre um fundo claro, cada grão fica visível: a catação depende de ver a diferença de aspecto (cor, tamanho, forma).", 3, k => { cai(k); pedras.mover((i, p) => ({ pos: new V3(p.pos.x, lerp(.15, p.pos.y, ease(seg(k, .3 + i / 30, .7 + i / 30))), p.pos.z) })); rF.visible = rP.visible = rS.visible = false; }],
    ["Identificar cada tipo de sólido pelo aspecto", "As pedrinhas são cinzentas e irregulares; o feijão é escuro, liso e alongado. Sem essa diferença visível a catação não funciona.", 2.5, k => { rF.visible = rP.visible = k > .1; K.brilho(pedras, k > .1 && Math.sin(k * 30) > 0, 0x335577); }],
    ["Retirar as pedrinhas com a pinça, uma a uma", "Separação manual: a pinça evita contaminar a amostra com as mãos. É lenta, por isso só serve para pequenas quantidades de grãos grandes.", 6, k => { K.brilho(pedras, false); const ativa = Math.min(7, Math.floor(k * 8));
      pedras.mover((i, p) => { const u = i < ativa ? 1 : i === ativa ? ease(seg(k * 8 - i, 0, 1)) : 0, d = destino(i); return { pos: new V3(lerp(p.pos.x, d.x, u), p.pos.y + Math.sin(u * PI) * .07, lerp(p.pos.z, d.z, u)) }; });
      const alvo = pedras.P[ativa], d = destino(ativa), u = ease(seg(k * 8 - ativa, 0, 1)); pinca.position.set(lerp(alvo.pos.x, d.x, u) + .01, .03 + Math.sin(u * PI) * .07, lerp(alvo.pos.z, d.z, u)); }],
    ["Guardar cada fração em seu recipiente", "Resultado: feijão limpo na bandeja e as pedrinhas na placa. Confira se não sobrou nenhum grão misturado.", 2.5, k => { rS.visible = k > .2; rP.visible = false; pinca.position.set(.1, .05, .1); }]
  ] };
};

C.peneiracao = K => {
  mesa(K); const bacia = K.caixaM(.2, .03, .2, 0x8aa0b0, 0, 0, 0, { metalness: .3 });
  const aro = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .026, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0xd9dde1, metalness: .55, roughness: .35, side: THREE.DoubleSide }))); aro.position.y = .2;   // peneira erguida acima da bacia: dá para ver a areia caindo
  const cabo = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .07, 16), new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: .7 }))); cabo.rotation.z = PI / 2; cabo.position.set(.12, 0, 0); aro.add(cabo); cabo.position.y = 0;
  const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d"); c.strokeStyle = "#555"; c.lineWidth = 3; for (let i = 0; i <= 128; i += 10) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 4);
  const tela = new THREE.Mesh(new THREE.CircleGeometry(.085, 48), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: .1, metalness: .6, side: THREE.DoubleSide })); tela.rotation.x = -PI / 2; tela.position.y = .05; aro.add(tela); tela.position.y = -.012;
  const pedras = K.lote("pedras", 18, () => ({ pos: new V3((rnd() - .5) * .12, .197, (rnd() - .5) * .12), s: .009 }));
  const areia = K.lote("areia", 260, () => ({ pos: new V3((rnd() - .5) * .13, .192, (rnd() - .5) * .13), s: .0022, fim: new V3((rnd() - .5) * .16, .032 + rnd() * .006, (rnd() - .5) * .16), atr: rnd() }));
  const rA = K.rotulo("areia: passa pela malha e cai na bacia", .14, .06, .05), rP = K.rotulo("pedras: ficam retidas na peneira", -.05, .25, 0);
  let x = 0; K.anims.push(t => { if (!K.S.agita) return; x = Math.sin(t * 18) * .006; aro.position.x = x; });
  return { titulo: "Peneiração: areia com pedras", passos: [
    ["Escolher a peneira com a malha entre os dois tamanhos", "A abertura da malha precisa ser maior que os grãos de areia e menor que as pedras: é o tamanho das partículas que separa.", 2.5, k => { K.S.agita = false; aro.position.x = 0; areia.mover((i, p) => ({ pos: new V3(p.pos.x, lerp(.34, p.pos.y, ease(k)), p.pos.z) })); pedras.mover((i, p) => ({ pos: new V3(p.pos.x, lerp(.34, p.pos.y, ease(k)), p.pos.z) })); rA.visible = rP.visible = false; }],
    ["Agitar a peneira com movimentos suaves", "A agitação faz cada grão encontrar uma abertura. Os grãos menores que a malha caem por ela.", 5, k => { K.S.agita = k < .98; areia.mover((i, p) => { const u = ease(seg(k, p.atr * .7, p.atr * .7 + .3)); return { pos: new V3(lerp(p.pos.x, p.fim.x, u), lerp(p.pos.y, p.fim.y, u), lerp(p.pos.z, p.fim.z, u)) }; }); }],
    ["Recolher o que passou e o que ficou retido", "Duas frações: o que passou pela malha (areia, embaixo) e o que ficou na peneira (pedras, em cima).", 2.5, k => { K.S.agita = false; aro.position.x = 0; rA.visible = rP.visible = k > .1; }]
  ] };
};

C.ventilacao = K => {
  mesa(K); const bandeja = K.caixaM(.2, .012, .16, 0xd8c49a, 0, 0, 0);
  const vent = new THREE.Group(); vent.add(K.base.caixa(.05, .012, .05, K.M.plastico(0x2b2e33), 0, 0, 0)); vent.add(K.base.cil(.005, .005, .09, K.M.metal(), .012));
  const helice = new THREE.Group(); for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.006, .055, .02), K.M.plastico(0x2f86de)); p.position.y = .03; const h = new THREE.Group(); h.add(p); h.rotation.x = i * PI / 2; helice.add(h); }
  const gradeV = new THREE.Mesh(new THREE.TorusGeometry(.065, .003, 8, 40), K.M.metal()); gradeV.rotation.y = PI / 2; const cab = new THREE.Group(); cab.add(helice, gradeV); cab.position.set(0, .11, 0); vent.add(cab); vent.position.set(-.2, 0, 0); K.add(vent);
  const feijao = K.lote("feijao", 40, () => ({ pos: new V3((rnd() - .5) * .16, .017, (rnd() - .5) * .12), rot: new THREE.Euler(PI / 2, rnd() * 6, 0), s: .009 }));
  const casca = K.lote("casca", 60, () => ({ pos: new V3((rnd() - .5) * .16, .02, (rnd() - .5) * .12), s: .007, v: .5 + rnd() }));
  const rC = K.rotulo("cascas leves: arrastadas pelo ar", .2, .1, 0), rF = K.rotulo("grãos pesados: ficam", 0, .06, -.07);
  K.anims.push(t => { if (K.S.vento) helice.rotation.x = t * 30; });
  return { titulo: "Ventilação: grãos com cascas", passos: [
    ["Colocar a mistura de grãos e cascas na bandeja", "Grãos e cascas têm densidades muito diferentes. A corrente de ar empurra mais o que é leve e tem muita área.", 2.5, k => { K.S.vento = false; casca.mover((i, p) => ({ pos: p.pos })); rC.visible = rF.visible = false; }],
    ["Ligar a corrente de ar", "O ar exerce força sobre a superfície das partículas: as cascas, leves e largas, ganham velocidade; os grãos, densos, quase não se movem.", 5, k => { K.S.vento = true; casca.mover((i, p) => { const u = ease(seg(k, i / 120, i / 120 + .5 / p.v)); return { pos: new V3(p.pos.x + u * .35, p.pos.y + Math.sin(u * PI) * .08 + u * .02, p.pos.z + Math.sin(i) * u * .05), rot: new THREE.Euler(u * 9, u * 5, 0) }; }); }],
    ["Recolher os grãos limpos", "Resultado: os grãos ficaram na bandeja e as cascas foram parar longe, levadas pelo vento. Assim se abana o arroz e se limpa o café na roça.", 2.5, k => { K.S.vento = false; rC.visible = rF.visible = k > .1; }]
  ] };
};

C.levigacao = (K, garimpo = false) => {
  mesa(K);
  if (garimpo) {
    const bateia = K.add(K.base.lathe([[0, 0], [.03, 0], [.13, .045], [.135, .05], [.13, .052], [.028, .004], [0, .004]], new THREE.MeshStandardMaterial({ color: 0x6b6f75, metalness: .8, roughness: .35, side: THREE.DoubleSide }), 64)); bateia.position.y = .02;
    const agua = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.1, .04, .025, 48), matLiquido("#8fb7c9", .55))); agua.position.y = .035;
    const areia = K.lote("areia", 520, () => { const a = rnd() * 6.3, r = .02 + rnd() * .08; return { pos: new V3(Math.cos(a) * r, .028 + r * .3, Math.sin(a) * r), s: .0018 + rnd() * .0022, a, r }; });
    const ouro = K.lote("ouro", 12, () => { const a = rnd() * 6.3, r = rnd() * .06; return { pos: new V3(Math.cos(a) * r, .03, Math.sin(a) * r), s: .0045 + rnd() * .003, a, r }; });
    const rO = K.rotulo("ouro: muito denso (19,3 g/cm³), fica no fundo", 0, .09, 0), rA = K.rotulo("areia: menos densa (2,65 g/cm³), sai com a água", .16, .07, .05);
    return { titulo: "Levigação na bateia: ouro e areia", passos: [
      ["Colocar o cascalho com água na bateia", "Ouro e areia são insolúveis e de densidades muito diferentes. A água é o meio que arrasta o que é leve.", 2.5, k => { agua.scale.setScalar(.2 + .8 * ease(k)); areia.mover((i, p) => ({ pos: p.pos })); ouro.mover((i, p) => ({ pos: p.pos })); rO.visible = rA.visible = false; }],
      ["Girar a bateia com movimentos circulares", "A corrente de água levanta e leva as partículas menos densas para a borda; as mais densas (o ouro) escorregam para o centro e para o fundo.", 6, k => { bateia.rotation.y = k * 12; areia.mover((i, p) => { const u = ease(seg(k, i / 1100, i / 1100 + .5)), r = p.r + u * .12, a = p.a + k * 8; return { pos: new V3(Math.cos(a) * r, p.pos.y + u * .03 - (r > .14 ? (r - .14) * 2 : 0), Math.sin(a) * r), s: r > .17 ? 0 : p.s }; });
        ouro.mover((i, p) => { const r = p.r * (1 - ease(k) * .8), a = p.a + k * 8; return { pos: new V3(Math.cos(a) * r, .026, Math.sin(a) * r) }; }); }],
      ["Recolher o ouro que ficou no fundo", "Resultado: as pepitas e o pó de ouro concentrados no centro. É a mesma ideia da mineração artesanal (com cuidado ambiental: nada de mercúrio!).", 2.5, k => { rO.visible = rA.visible = k > .1; }]
    ] };
  }
  const calha = K.add(K.base.caixa(.32, .012, .09, new THREE.MeshStandardMaterial({ color: 0x9a7b55, roughness: .8 }), 0, 0, 0)); calha.position.set(-.04, .09, 0); calha.rotation.z = -.22;
  const lado = [-1, 1].map(s => { const b = K.add(K.base.caixa(.32, .03, .006, new THREE.MeshStandardMaterial({ color: 0x8a6b45 }), 0, 0, 0)); b.position.set(-.04, .095, s * .045); b.rotation.z = -.22; return b; });
  const bq = K.vaso("bequer", .17, 0, 0), pis = K.peca("pisseta", -.25, .12, 0, { rz: -1.3 });
  const pos = (u, h = .012) => new V3(-.17 + u * .26, .118 - u * .062 + h, 0);
  const areia = K.lote("areia", 160, () => { const u = rnd() * .45; return { pos: pos(u).add(new V3(0, 0, (rnd() - .5) * .07)), s: .0028 }; });
  const serr = K.lote("serragem", 50, () => { const u = rnd() * .45; return { pos: pos(u, .016).add(new V3(0, 0, (rnd() - .5) * .07)), s: .006, v: rnd() }; });
  const agua = K.fluxo([[-.24, .12, 0], [-.17, .135, 0], [0, .1, 0], [.09, .07, 0], [.17, .045, 0]], { n: 70, cor: 0x7fc3ff, r: .0026, vel: .5 });
  /* lâmina de água correndo sobre a calha, com reflexos que descem */
  const cvL = document.createElement("canvas"); cvL.width = 256; cvL.height = 64; const xl = cvL.getContext("2d"); xl.fillStyle = "#9fd0ec"; xl.fillRect(0, 0, 256, 64); for (let i = 0; i < 40; i++) { xl.strokeStyle = `rgba(255,255,255,${.25 + rnd() * .4})`; xl.lineWidth = 1 + rnd() * 2; const y = rnd() * 64, x = rnd() * 256; xl.beginPath(); xl.moveTo(x, y); xl.quadraticCurveTo(x + 15, y + (rnd() - .5) * 8, x + 30 + rnd() * 30, y); xl.stroke(); }
  const texL = new THREE.CanvasTexture(cvL); texL.wrapS = texL.wrapT = THREE.RepeatWrapping; texL.repeat.set(3, 1);
  const lamina = K.add(new THREE.Mesh(new THREE.BoxGeometry(.31, .003, .078), new THREE.MeshPhysicalMaterial({ color: 0xbfe3f5, map: texL, transparent: true, opacity: 0, roughness: .05, clearcoat: 1, depthWrite: false })));
  lamina.position.set(-.04, .0975, 0); lamina.rotation.z = -.22; lamina.renderOrder = 2;
  K.anims.push(t => { texL.offset.x = -t * .6; lamina.visible = lamina.material.opacity > .01; });
  const rS = K.rotulo("serragem: leve, levada pela água", .17, .13, 0), rA = K.rotulo("areia: densa, fica na calha", -.12, .15, 0);
  return { titulo: "Levigação: areia e serragem", passos: [
    ["Espalhar a mistura na calha inclinada", "A levigação separa sólidos de densidades diferentes usando uma corrente de água.", 2.5, k => { agua.ligar(false); lamina.material.opacity = 0; serr.mover((i, p) => ({ pos: p.pos })); bq.camadas([]); rS.visible = rA.visible = false; }],
    ["Passar uma corrente de água", "A água arrasta primeiro as partículas menos densas (serragem, 0,2 a 0,6 g/cm³); a areia, mais densa (2,65 g/cm³), quase não se move.", 6, k => { agua.ligar(k < .98); lamina.material.opacity = k < .98 ? .62 * Math.min(1, k * 6) : .25; serr.mover((i, p) => { const u = ease(seg(k, p.v * .5, p.v * .5 + .4)); const a = p.pos, d = new V3(.17 + (rnd() - .5) * .0, .03 + p.v * .02, (p.pos.z) * .4); return { pos: new V3(lerp(a.x, d.x, u), lerp(a.y, d.y, u) + Math.sin(u * PI) * .02, lerp(a.z, d.z, u)) }; }); bq.camadas([[0, .01 + .03 * k, "#8fb7c9", .5]]); }],
    ["Recolher as duas frações", "Resultado: a areia limpa ficou na calha; a água levou a serragem para o béquer, onde ela boia.", 2.5, k => { agua.ligar(false); lamina.material.opacity = .25 * (1 - k); rS.visible = rA.visible = k > .1; }]
  ] };
};

C.magnetica = K => {
  mesa(K); const vr = K.peca("vidro-relogio", 0, 0, 0, { s: 1.6 }), pl = K.peca("placa-petri", .17, 0, 0);
  const ima = new THREE.Group(); const corpo = new THREE.Mesh(new THREE.TorusGeometry(.025, .009, 16, 32, PI), new THREE.MeshStandardMaterial({ color: 0xd3302a, roughness: .4 })); corpo.rotation.z = PI; ima.add(corpo);
  [-1, 1].forEach(s => { const p = new THREE.Mesh(new THREE.BoxGeometry(.018, .016, .018), new THREE.MeshStandardMaterial({ color: 0xc9ced3, metalness: .9, roughness: .3 })); p.position.set(s * .025, -.006, 0); ima.add(p); }); K.add(ima);
  const ferro = K.lote("ferro", 120, () => { const a = rnd() * 6.3, r = rnd() * .055; return { pos: new V3(Math.cos(a) * r, .012 + r * .15, Math.sin(a) * r), rot: new THREE.Euler(PI / 2, rnd() * 6, rnd()), s: .004, alvo: new V3((rnd() > .5 ? 1 : -1) * .025 + (rnd() - .5) * .01, -.016 - rnd() * .01, (rnd() - .5) * .016) }; });
  K.lote("enxofre", 160, () => { const a = rnd() * 6.3, r = rnd() * .055; return { pos: new V3(Math.cos(a) * r, .012 + r * .15, Math.sin(a) * r), s: .003 }; });
  const rF = K.rotulo("limalha de ferro: atraída", .1, .16, 0), rS = K.rotulo("enxofre: não é atraído", -.05, .05, .07);
  const pImã = (x, y) => ima.position.set(x, y, 0);
  return { titulo: "Separação magnética: ferro e enxofre", passos: [
    ["Espalhar a mistura de ferro e enxofre", "O ferro é ferromagnético (atraído por ímã); o enxofre não é. É uma mistura heterogênea: dá para ver os grãos cinza e amarelos.", 2.5, k => { pImã(0, .2); ferro.mover((i, p) => ({ pos: p.pos })); rF.visible = rS.visible = false; }],
    ["Aproximar o ímã protegido por um saco plástico", "O plástico evita que a limalha grude direto no ímã, o que facilita soltar depois.", 3, k => { pImã(0, lerp(.2, .06, ease(k))); ferro.mover((i, p) => { const u = ease(seg(k, .5 + (p.pos.length() * 4), 1)); const a = p.alvo.clone().add(ima.position); return { pos: p.pos.clone().lerp(a, u) }; }); }],
    ["Levantar o ímã com o ferro preso", "Só o ferro sai. O enxofre fica no vidro de relógio. Se a mistura tivesse sido aquecida, ferro e enxofre reagiriam (formando FeS, que não é atraído).", 3, k => { pImã(lerp(0, .17, ease(k)), .06 + Math.sin(k * PI) * .06); ferro.mover((i, p) => ({ pos: p.alvo.clone().add(ima.position) })); rF.visible = rS.visible = k > .5; }],
    ["Soltar o ferro em outro recipiente", "Tirando o saco plástico de perto do ímã, a limalha cai na placa: as duas frações estão separadas.", 2.5, k => { pImã(.17, .06 + k * .05); ferro.mover((i, p) => { const u = ease(k); const a = p.alvo.clone().add(new V3(.17, .06, 0)), d = new V3(.17 + p.alvo.x * .8, .008, p.alvo.z * 2); return { pos: a.lerp(d, u) }; }); }]
  ] };
};

C.flotacao = (K, tipo = "serragem") => {
  mesa(K); const bq = K.vaso("bequer", 0, 0, 0, { s: 1.4 }), esp = K.peca("espatula", .14, .09, 0, { rz: .4 });
  const leve = tipo === "plastico" ? "plastico_pp" : "serragem", pesado = tipo === "plastico" ? "plastico_pet" : "areia", R = .044;
  const l = K.lote(leve, 50, () => { const a = rnd() * 6.3, r = rnd() * R * .9; return { pos: new V3(Math.cos(a) * r, .2, Math.sin(a) * r), s: tipo === "plastico" ? .008 : .006, y: .118 + rnd() * .003, a, r, v: rnd() }; });
  const p = K.lote(pesado, tipo === "plastico" ? 40 : 220, () => { const a = rnd() * 6.3, r = rnd() * R * .9; return { pos: new V3(Math.cos(a) * r, .2, Math.sin(a) * r), s: tipo === "plastico" ? .008 : .0026, y: .012 + rnd() * .01, v: rnd() }; });
  const rL = K.rotulo(tipo === "plastico" ? "PP (0,90 g/cm³): boia" : "serragem: boia", 0, .17, 0), rP = K.rotulo(tipo === "plastico" ? "PET (1,38 g/cm³): afunda" : "areia: afunda", .09, .03, 0);
  return { titulo: tipo === "plastico" ? "Flotação por densidade: plásticos PET e PP" : "Flotação: areia e serragem", passos: [
    ["Encher o recipiente com água", tipo === "plastico" ? "A água (1,00 g/cm³) é o líquido de separação: o que for menos denso que ela boia, o que for mais denso afunda." : "A água é um líquido que não dissolve nenhum dos dois sólidos e tem densidade intermediária entre eles.", 2, k => { bq.camadas([[0, .085 * ease(k), "#9fd3ff", .45]]); l.mover((i, q) => ({ pos: q.pos })); p.mover((i, q) => ({ pos: q.pos })); rL.visible = rP.visible = false; }],
    ["Adicionar a mistura e agitar", "Ao misturar, cada sólido é molhado e fica livre para se mover conforme a sua densidade.", 3, k => { l.mover((i, q) => ({ pos: new V3(q.pos.x, lerp(.2, .07, ease(seg(k, q.v * .3, q.v * .3 + .5))), q.pos.z) })); p.mover((i, q) => ({ pos: new V3(q.pos.x, lerp(.2, .07, ease(seg(k, q.v * .3, q.v * .3 + .5))), q.pos.z) })); }],
    ["Deixar em repouso", "O empuxo vence o peso do que é menos denso que a água: ele sobe e flutua. O mais denso vai para o fundo.", 4, k => { l.mover((i, q) => ({ pos: new V3(q.pos.x, lerp(.07, q.y, ease(seg(k, q.v * .3, q.v * .3 + .6))), q.pos.z) })); p.mover((i, q) => ({ pos: new V3(q.pos.x, lerp(.07, q.y, ease(seg(k, q.v * .3, q.v * .3 + .6))), q.pos.z) })); rL.visible = rP.visible = k > .7; }],
    ["Retirar com a espátula o que flutua", "Resultado: duas frações. É assim que as recicladoras separam o PET (afunda) do PP e do PE das tampinhas (boiam).", 3, k => { esp.position.set(lerp(.14, 0, ease(seg(k, 0, .4))), lerp(.09, .13, ease(seg(k, 0, .4))) + ease(seg(k, .6, 1)) * .05, 0); l.mover((i, q) => { const u = ease(seg(k, .5, 1)); return { pos: new V3(q.pos.x * (1 - u * .8), q.y + u * .06, q.pos.z * (1 - u * .8)) }; }); }]
  ] };
};

C.flotacaoBolhas = K => {
  mesa(K); const cel = K.add(new THREE.Mesh(new THREE.BoxGeometry(.18, .2, .12), K.M.vidroGrosso())); cel.position.y = .1;
  const pol = K.add(new THREE.Mesh(new THREE.BoxGeometry(.175, .14, .115), matLiquido("#7d8a86", .55))); pol.position.y = .075;
  const espuma = K.add(new THREE.Mesh(new THREE.BoxGeometry(.175, .03, .115), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 1 }))); espuma.position.y = .16; espuma.scale.y = .01;
  const agit = new THREE.Group(); agit.add(K.base.cil(.003, .003, .2, K.M.metal(), 0)); const pa = new THREE.Mesh(new THREE.BoxGeometry(.06, .015, .004), K.M.metal()); agit.add(pa); agit.position.y = .02; K.add(agit);
  const bol = K.fluxo([[0, .01, 0], [.01, .08, .01], [-.01, .16, 0]], { n: 60, cor: 0xffffff, r: .003, vel: .4, op: .5 });
  const min = K.lote("ferro", 80, () => ({ pos: new V3((rnd() - .5) * .16, .02 + rnd() * .1, (rnd() - .5) * .1), s: .003, v: rnd() }));
  const gan = K.lote("areia", 120, () => ({ pos: new V3((rnd() - .5) * .16, .02 + rnd() * .1, (rnd() - .5) * .1), s: .0028 }));
  const rM = K.rotulo("mineral hidrofóbico: sobe preso às bolhas", 0, .22, 0), rG = K.rotulo("ganga (areia): afunda", .14, .03, 0);
  K.anims.push(t => { if (K.S.gira) agit.rotation.y = t * 10; });
  return { titulo: "Flotação por bolhas (minérios)", passos: [
    ["Moer o minério e formar a polpa com água", "O minério moído vira partículas finas. Com água, forma uma polpa (suspensão).", 2.5, k => { K.S.gira = false; bol.ligar(false); espuma.scale.y = .01; min.mover((i, p) => ({ pos: p.pos })); gan.mover((i, p) => ({ pos: p.pos })); rM.visible = rG.visible = false; }],
    ["Adicionar o coletor e agitar", "O coletor é um reagente que gruda na superfície do mineral de interesse e a deixa hidrofóbica (repele a água). A ganga continua hidrofílica.", 3, k => { K.S.gira = true; }],
    ["Injetar ar: as bolhas carregam o mineral", "As partículas hidrofóbicas se prendem às bolhas de ar e sobem até a espuma. Não é a densidade que separa aqui: é a afinidade pela água.", 6, k => { K.S.gira = true; bol.ligar(true); espuma.scale.y = .01 + ease(k); min.mover((i, p) => { const u = ease(seg(k, p.v * .6, p.v * .6 + .35)); return { pos: new V3(p.pos.x, lerp(p.pos.y, .16 + (rnd() - .5) * .0, u), p.pos.z) }; }); gan.mover((i, p) => ({ pos: new V3(p.pos.x, lerp(p.pos.y, .006, ease(k)), p.pos.z) })); }],
    ["Raspar a espuma com o concentrado", "Resultado: o concentrado mineral na espuma e o rejeito no fundo. Assim se concentram minérios de cobre, zinco e chumbo.", 2.5, k => { K.S.gira = false; bol.ligar(false); rM.visible = rG.visible = k > .1; }]
  ] };
};

C.dissolucao = K => {
  mesa(K, 1, .4); const bq = K.vaso("bequer", -.3, 0, 0, { s: 1.3 }), bas = K.peca("bastao", -.3, .1, 0, { rz: -1.25 });
  const sup = K.peca("suporte", 0, 0, -.02), arg = K.peca("argola", 0, .17, .055, { ry: -PI / 2 }), fun = K.peca("funil-vidro", 0, .13, .145), erl = K.vaso("erlenmeyer", 0, 0, .145);
  const papel = K.add(new THREE.Mesh(new THREE.ConeGeometry(.038, .045, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xfbfbf7, roughness: 1, side: THREE.DoubleSide }))); papel.rotation.x = PI; papel.position.set(0, .23, .145);
  const tripe = K.peca("tripe", .3, 0, 0), tela = K.peca("tela", .3, .2, 0), bico = K.peca("bico-bunsen", .3, 0, 0), cap = K.vaso("capsula", .3, .205, 0, { s: 1.1 }), fogo = K.chamas(bico);
  const sal = K.lote("nacl", 120, () => { const a = rnd() * 6.3, r = rnd() * .036; return { pos: new V3(-.3 + Math.cos(a) * r, .012 + rnd() * .006, Math.sin(a) * r), s: .0026, v: rnd() }; });
  const areia = K.lote("areia", 160, () => { const a = rnd() * 6.3, r = rnd() * .036; return { pos: new V3(-.3 + Math.cos(a) * r, .008 + rnd() * .006, Math.sin(a) * r), s: .0026, cone: new V3(Math.cos(a) * r * .5, .225 - (1 - r / .036) * .03, .145 + Math.sin(a) * r * .5) }; });
  const crist = K.lote("nacl", 60, () => { const a = rnd() * 6.3, r = rnd() * .03; return { pos: new V3(.3 + Math.cos(a) * r, .209 + r * .3, Math.sin(a) * r), s: .003 }; });
  const jato = K.fluxo([[-.26, .13, .04], [-.12, .2, .1], [0, .245, .145]], { n: 30, r: .0025, vel: .8 }), pinga = K.fluxo([[0, .13, .145], [0, .03, .145]], { n: 6, r: .0022, vel: .9, gota: true });
  const vap = K.efeito(vapor(.03, .24, .1, 20, 0)); vap.position.x = .3;
  const rA = K.rotulo("areia retida no papel (resíduo)", .1, .28, .145), rF = K.rotulo("filtrado: água + sal dissolvido", .12, .06, .145), rS = K.rotulo("sal cristalizado", .3, .28, 0);
  K.anims.push(t => { if (K.S.mexe) { bas.rotation.y = t * 6; } vap.visible = !!K.S.ferve; });
  return { titulo: "Dissolução fracionada: sal e areia", passos: [
    ["Adicionar água à mistura de sal e areia", "A água dissolve o sal (solúvel) e não dissolve a areia (insolúvel). É a diferença de solubilidade que será explorada.", 2.5, k => { K.S.mexe = K.S.ferve = false; fogo(false); bq.camadas([[0, .07 * ease(k), "#a9d8f5", .5]]); sal.mover((i, p) => ({ pos: p.pos })); areia.mover((i, p) => ({ pos: p.pos })); crist.mover((i, p) => ({ pos: p.pos, s: 0 })); erl.camadas([]); cap.camadas([]); jato.ligar(false); pinga.ligar(false); [rA, rF, rS].forEach(r => r.visible = false); }],
    ["Agitar com o bastão: o sal se dissolve", "Os íons Na⁺ e Cl⁻ se separam e ficam rodeados por moléculas de água. Os cristais desaparecem, mas o sal continua lá (a massa se conserva).", 4, k => { K.S.mexe = true; sal.mover((i, p) => ({ pos: p.pos, s: p.v > ease(k) ? p.s : 0 })); }],
    ["Filtrar: a areia fica no papel", "O papel de filtro tem poros que deixam passar a solução e retêm os grãos de areia. O líquido que passa é o filtrado.", 6, k => { K.S.mexe = false; bq.position.y = 0; bq.rotation.z = -ease(seg(k, 0, .15)) * .9; bq.position.set(-.3 + ease(seg(k, 0, .15)) * .2, ease(seg(k, 0, .15)) * .14, .06);
      jato.ligar(k > .12 && k < .7); pinga.ligar(k > .2 && k < .95); bq.camadas([[0, .07 * (1 - ease(seg(k, .12, .7))), "#a9d8f5", .5]]); erl.camadas([[0, .05 * ease(seg(k, .2, 1)), "#a9d8f5", .5]]);
      areia.mover((i, p) => { const u = ease(seg(k, .15 + (i / 160) * .3, .45 + (i / 160) * .3)); return { pos: bq.localToWorld(p.pos.clone().sub(new V3(-.3, 0, 0)).divideScalar(1.3)).sub(K.g.position).lerp(p.cone, u) }; }); rA.visible = rF.visible = k > .9; }],
    ["Evaporar o filtrado na cápsula", "Aquecendo, a água evapora e sai como vapor; o sal, que não evapora nessa temperatura, cristaliza no fundo da cápsula.", 6, k => { bq.rotation.z = 0; bq.position.set(-.3, 0, 0); fogo(true); K.S.ferve = k < .9; cap.camadas([[0, .02 * (1 - ease(k)), "#a9d8f5", .5]]); erl.camadas([]); crist.mover((i, p) => ({ pos: p.pos, s: (i / 60) < ease(seg(k, .3, 1)) ? p.s : 0 })); rS.visible = k > .8; }]
  ] };
};

C.sedimentacao = K => {
  mesa(K); const pv = K.vaso("proveta", 0, 0, 0, { s: 1.2 });
  const H = .3, grupo = (id, n, y, s) => K.lote(id, n, () => ({ pos: new V3((rnd() - .5) * .028, .04 + rnd() * .24, (rnd() - .5) * .028), s, y: y + rnd() * .008 }));
  const pedras = grupo("pedras", 12, .01, .006), areia = grupo("areia", 220, .022, .0022), argila = grupo("argila", 300, .034, .0014);
  const rel = K.rotulo("", 0, 0, 0);
  const r1 = K.rotulo("pedras (assentam em segundos)", .08, .012, 0), r2 = K.rotulo("areia (minutos)", -.08, .04, 0), r3 = K.rotulo("argila (horas a dias)", .08, .075, 0), r4 = K.rotulo("água clarificada", .07, .2, 0);
  const cai = (l, k) => l.mover((i, p) => ({ pos: new V3(p.pos.x, lerp(p.pos.y, p.y, ease(Math.min(1, k * (1 + i % 3 * .1)))), p.pos.z) }));
  return { titulo: "Sedimentação fracionada: pedras, areia e argila", passos: [
    ["Agitar a mistura com água na proveta", "Todas as partículas ficam espalhadas pela água: a mistura fica turva.", 2, k => { pv.camadas([[0, .25, "#b08a63", .6]]); [pedras, areia, argila].forEach(l => l.mover((i, p) => ({ pos: p.pos }))); [r1, r2, r3, r4].forEach(r => r.visible = false); }],
    ["Primeiros segundos: as pedras assentam", "A velocidade de queda cresce com o quadrado do raio da partícula (lei de Stokes): as maiores e mais densas chegam primeiro ao fundo.", 2.5, k => { cai(pedras, k); r1.visible = k > .6; }],
    ["Alguns minutos: a areia assenta", "Grãos de areia (cerca de 0,5 mm) caem por cima das pedras.", 3, k => { cai(areia, k); pv.camadas([[0, .25, "#b08a63", .6 - .2 * k]]); r2.visible = k > .6; }],
    ["Horas ou dias: a argila assenta e a água clareia", "A argila tem partículas de micrômetros: cai muito devagar. Coagulantes (como na estação de tratamento) ou a centrífuga aceleram.", 4, k => { cai(argila, k); pv.camadas([[0, .25, "#b9d7e6", .55 - .3 * k]]); r3.visible = r4.visible = k > .6; }]
  ] };
};

C.decantacaoSL = K => {
  mesa(K); const b1 = K.vaso("bequer", 0, 0, 0, { s: 1.3 }), b2 = K.vaso("bequer", .15, 0, 0, { s: 1.3 }), bas = K.peca("bastao", .02, .11, 0);
  const areia = K.lote("areia", 260, () => { const a = rnd() * 6.3, r = rnd() * .04; return { pos: new V3(Math.cos(a) * r, .02 + rnd() * .08, Math.sin(a) * r), s: .0025, y: .008 + rnd() * .012 }; });
  const jato = K.fluxo([[.05, .135, 0], [.09, .13, 0], [.12, .06, 0]], { n: 30, r: .0028, vel: .9 });
  const rA = K.rotulo("areia: fica no fundo", -.06, .03, 0), rL = K.rotulo("água: transferida pelo bastão", .2, .14, 0);
  return { titulo: "Decantação: água e areia", passos: [
    ["Deixar a mistura em repouso", "A areia, mais densa que a água, assenta no fundo pela ação da gravidade. Isso se chama sedimentação.", 4, k => { b1.rotation.z = 0; b1.position.set(0, 0, 0); b1.camadas([[0, .075, "#b9a07a", .55 - .25 * ease(k)]]); b2.camadas([]); jato.ligar(false); areia.mover((i, p) => ({ pos: new V3(p.pos.x, lerp(p.pos.y, p.y, ease(k)), p.pos.z) })); rA.visible = rL.visible = false; bas.visible = false; }],
    ["Inclinar com cuidado e verter o líquido com o bastão", "Decantar é transferir o líquido de cima sem levantar o sedimento. O bastão guia o filete e evita respingos.", 6, k => { bas.visible = true; const u = ease(seg(k, 0, .2)); b1.rotation.z = -u * .75; b1.position.set(-u * .02, u * .05, 0); bas.position.set(.06, .14, 0); bas.rotation.z = -.9;
      jato.ligar(k > .15 && k < .95); b1.camadas([[0, .075 * (1 - .75 * ease(seg(k, .15, .95))), "#c8dde8", .45]]); b2.camadas([[0, .06 * ease(seg(k, .2, 1)), "#c8dde8", .45]]); areia.mover((i, p) => ({ pos: b1.localToWorld(new V3(p.pos.x, p.y, p.pos.z).divideScalar(1)).sub(K.g.position) })); }],
    ["Parar antes de o sedimento sair", "Resultado: o líquido sobrenadante no segundo béquer e a areia no primeiro. Um pouco de água sempre fica: a separação não é perfeita.", 2.5, k => { jato.ligar(false); b1.rotation.z = -.75 * (1 - ease(k)); b1.position.set(-.02 * (1 - ease(k)), .05 * (1 - ease(k)), 0); areia.mover((i, p) => ({ pos: b1.localToWorld(new V3(p.pos.x, p.y, p.pos.z)).sub(K.g.position) })); rA.visible = rL.visible = k > .5; }]
  ] };
};

C.decantacaoLL = K => {
  mesa(K); const sup = K.peca("suporte", 0, 0, -.02), arg = K.peca("argola", 0, .18, .055, { ry: -PI / 2 });
  const fb = K.peca("funil-bromo", 0, .155, .145); const tira = []; fb.traverse(o => { if (o.isMesh && o.material && o.material.transparent && o.material.color && [0x3c8de0, 0xf2c94c].includes(o.material.color.getHex()) && !o.material.userData.vidro) tira.push(o); }); tira.forEach(o => o.parent.remove(o));
  const perfil = [...K.base.curva([[0.004, 0.072], [0.018, 0.088], [0.034, 0.122], [0.038, 0.15], [0.03, 0.18], [0.0135, 0.198], [0.01, 0.206]]), [0.01, 0.22]], liq = new THREE.Group(); fb.children[0].add(liq);
  let chave = ""; const camadas = (hA, hO) => { const k = Math.round(hA * 3000) + ":" + Math.round(hO * 3000); if (k === chave) return; chave = k; liq.children.slice().forEach(o => { liq.remove(o); o.geometry.dispose(); }); if (hA > .0735) liq.add(K.base.liquido(perfil, hA, "#7fc3ff", .073)); if (hO > hA + .001) liq.add(K.base.liquido(perfil, hO, "#e9b82d", Math.max(.073, hA))); };
  const torn = []; fb.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0x2f6fd6 && o.geometry.type !== "LatheGeometry") torn.push(o); });
  const erl = K.vaso("erlenmeyer", 0, 0, .145), b2 = K.vaso("bequer", .17, 0, .1);
  const pinga = K.fluxo([[0, .155, .145], [0, .06, .145]], { n: 14, r: .002, vel: 1.2, gota: true });
  const rI = K.rotulo("interface água | óleo", .09, .3, .145), rO = K.rotulo("óleo (0,92 g/cm³): em cima", .1, .34, .145), rA = K.rotulo("água (1,00 g/cm³): embaixo", .1, .27, .145);
  const abrir = v => torn.forEach(o => o.rotation.y = v ? PI / 2 : 0);
  return { titulo: "Decantação com funil de separação: água e óleo", passos: [
    ["Colocar a mistura no funil, com a torneira fechada", "Água e óleo são imiscíveis: formam duas fases líquidas. O mais denso (água) fica embaixo.", 2.5, k => { camadas(lerp(.073, .125, ease(k)), lerp(.073, .158, ease(k))); erl.camadas([]); pinga.ligar(false); abrir(false); [rI, rO, rA].forEach(r => r.visible = false); }],
    ["Tirar a tampa e esperar as fases se separarem", "Sem a tampa entra ar, e o líquido consegue escoar. Em repouso, a interface (a superfície entre as fases) fica nítida.", 2.5, k => { rI.visible = rO.visible = rA.visible = k > .3; }],
    ["Abrir a torneira e escoar a fase de baixo", "A água sai primeiro, por baixo. Feche a torneira quando a interface chegar perto dela.", 6, k => { abrir(k < .97); pinga.ligar(k < .97); const hA = lerp(.125, .0738, ease(k)); camadas(hA, hA + .033); erl.camadas([[0, .055 * ease(k), "#7fc3ff", .5]]); rI.visible = false; }],
    ["Retirar o óleo pela boca do funil", "O óleo sai por cima, para não se contaminar com as gotas de água que ficaram na haste. Resultado: duas frações líquidas separadas.", 3, k => { abrir(false); pinga.ligar(false); const hO = lerp(.107, .0736, ease(k)); camadas(.0736, hO); b2.camadas([[0, .03 * ease(k), "#e9b82d", .75]]); rO.visible = rA.visible = false; }]
  ] };
};

C.sifonacao = K => {
  mesa(K); const bloco = K.caixaM(.12, .1, .12, 0x6d5b4a, -.1, 0, 0), b1 = K.vaso("bequer", -.1, .1, 0, { s: 1.4 }), b2 = K.vaso("bequer", .12, 0, 0, { s: 1.4 });
  K.lote("areia", 200, () => { const a = rnd() * 6.3, r = rnd() * .044; return { pos: new V3(-.1 + Math.cos(a) * r, .112 + rnd() * .01, Math.sin(a) * r), s: .0025 }; });
  const pts = [[-.09, .14, 0], [-.07, .25, 0], [0, .27, 0], [.08, .22, 0], [.13, .03, 0]];
  const mang = K.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), 60, .0045, 10), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .35, roughness: .2, clearcoat: 1, depthWrite: false })));
  const fl = K.fluxo(pts, { n: 70, r: .0032, vel: .45 });
  const rS = K.rotulo("o líquido sobe e desce pela mangueira", 0, .31, 0), rA = K.rotulo("o sedimento fica", -.1, .2, .07);
  return { titulo: "Sifonação: água sobre areia", passos: [
    ["Deixar o sedimento assentar", "Primeiro a areia vai para o fundo. A sifonação vai retirar só o líquido de cima.", 2.5, k => { b1.camadas([[0, .085, "#c8dde8", .45]]); b2.camadas([]); fl.ligar(false); rS.visible = rA.visible = false; mang.visible = k > .9; }],
    ["Encher a mangueira e baixar a ponta", "A saída precisa ficar abaixo do nível do líquido no recipiente de origem: é a diferença de altura que mantém o escoamento.", 2.5, k => { mang.visible = true; }],
    ["O líquido escoa sozinho", "A pressão atmosférica empurra o líquido para dentro da mangueira, e o peso da coluna mais longa (do lado de fora) o puxa para baixo.", 6, k => { fl.ligar(k < .97); b1.camadas([[0, lerp(.085, .02, ease(k)), "#c8dde8", .45]]); b2.camadas([[0, .065 * ease(k), "#c8dde8", .45]]); rS.visible = rA.visible = k > .3; }]
  ] };
};

C.filtracao = K => {
  mesa(K); const sup = K.peca("suporte", 0, 0, -.02), arg = K.peca("argola", 0, .17, .055, { ry: -PI / 2 }), fun = K.peca("funil-vidro", 0, .13, .145), erl = K.vaso("erlenmeyer", 0, 0, .145);
  const papel = K.add(new THREE.Mesh(new THREE.ConeGeometry(.038, .045, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xfbfbf7, roughness: 1, side: THREE.DoubleSide }))); papel.rotation.x = PI; papel.position.set(0, .231, .145);
  const bq = K.vaso("bequer", -.2, 0, .14, { s: 1.2 }), bas = K.peca("bastao", -.06, .26, .145, { rz: -1.1 });
  const areia = K.lote("areia", 220, () => { const a = rnd() * 6.3, r = rnd() * .034; return { pos: new V3(Math.cos(a) * r, .008 + rnd() * .012, Math.sin(a) * r), s: .0025, cone: new V3(Math.cos(a) * r * .5, .214 + (r / .034) * .02, .145 + Math.sin(a) * r * .5) }; });
  const jato = K.fluxo([[-.135, .24, .145], [-.05, .27, .145], [0, .24, .145]], { n: 30, r: .0026, vel: .9 }), pinga = K.fluxo([[0, .13, .145], [0, .03, .145]], { n: 6, r: .0022, vel: .9, gota: true });
  const rR = K.rotulo("resíduo: areia retida no papel", .09, .29, .145), rF = K.rotulo("filtrado: água", .09, .05, .145);
  return { titulo: "Filtração simples: água e areia", passos: [
    ["Dobrar o papel de filtro e encaixar no funil", "O papel tem poros microscópicos: deixam passar a água e retêm os grãos sólidos maiores que eles.", 2.5, k => { papel.visible = k > .4; jato.ligar(false); pinga.ligar(false); erl.camadas([]); bq.rotation.z = 0; bq.position.set(-.2, 0, .14); bq.camadas([[0, .07, "#bba684", .55]]); areia.mover((i, p) => ({ pos: bq.localToWorld(p.pos.clone()).sub(K.g.position) })); rR.visible = rF.visible = false; }],
    ["Umedecer o papel com água da pisseta", "Molhado, o papel adere ao funil e a filtração fica mais rápida e sem bolhas.", 1.5, k => {}],
    ["Verter a mistura pelo bastão de vidro", "O bastão guia o líquido para o papel, sem respingar e sem ultrapassar a borda do papel.", 6, k => { const u = ease(seg(k, 0, .15)); bq.rotation.z = -u * .95; bq.position.set(-.2 + u * .05, u * .17, .145); jato.ligar(k > .12 && k < .75); pinga.ligar(k > .2);
      bq.camadas([[0, .07 * (1 - ease(seg(k, .12, .75))), "#bba684", .55]]); erl.camadas([[0, .05 * ease(seg(k, .25, 1)), "#cfe6f3", .45]]);
      areia.mover((i, p) => { const v = ease(seg(k, .2 + i / 220 * .4, .5 + i / 220 * .4)); return { pos: bq.localToWorld(p.pos.clone()).sub(K.g.position).lerp(p.cone, v) }; }); }],
    ["Esperar o líquido passar todo", "Resultado: o filtrado (água) no erlenmeyer e o resíduo (areia) no papel. A filtração separa sólidos insolúveis, não o que está dissolvido.", 3, k => { pinga.ligar(k < .7); jato.ligar(false); bq.rotation.z = -.95 * (1 - ease(k)); bq.position.set(-.15 - ease(k) * .05, .17 * (1 - ease(k)), .145 - ease(k) * .005); rR.visible = rF.visible = k > .5; }]
  ] };
};

C.vacuo = K => {
  mesa(K); const kit_ = K.vaso("kitassato", 0, 0, 0), sup = K.peca("suporte", 0, 0, -.13), gar = K.peca("garra", 0, .07, .015, { ry: -PI / 2 });
  const bu = K.peca("funil-buchner", 0, .14, 0);
  const mang = K.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.058, .141, 0], [.12, .14, 0], [.2, .05, .03], [.3, .02, .05]].map(p => new V3(...p))), 50, .005, 10), new THREE.MeshStandardMaterial({ color: 0xb8762f, roughness: .6 })));
  const bomba = K.caixaM(.1, .08, .08, 0x2f6fd6, .33, 0, .06); K.rotulo("bomba de vácuo (ou trompa d'água)", .33, .12, .06).visible = true;
  const bq = K.vaso("bequer", -.18, 0, 0, { s: 1.2 });
  const torta = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .008, 40), new THREE.MeshStandardMaterial({ color: 0xc9a36a, roughness: 1 }))); torta.position.y = .228;
  const jato = K.fluxo([[-.13, .24, 0], [-.05, .27, 0], [0, .24, 0]], { n: 30, r: .0026, vel: .9 }), pinga = K.fluxo([[0, .14, 0], [0, .03, 0]], { n: 18, r: .0022, vel: 1.8, gota: true });
  const ar = K.fluxo([[.06, .141, 0], [.12, .14, 0], [.2, .05, .03], [.3, .02, .05]], { n: 20, cor: 0xffffff, r: .0015, vel: .8, op: .5 });
  const rR = K.rotulo("o vácuo puxa o líquido: filtração rápida", .12, .3, 0);
  return { titulo: "Filtração a vácuo: Büchner e kitassato", passos: [
    ["Montar o funil de Büchner sobre o kitassato", "O kitassato tem paredes grossas para aguentar a pressão menor dentro dele. O Büchner tem o fundo perfurado, coberto por um papel de filtro.", 2.5, k => { torta.scale.y = .01; jato.ligar(false); pinga.ligar(false); ar.ligar(false); kit_.camadas([]); bq.camadas([[0, .07, "#bba684", .55]]); bq.rotation.z = 0; bq.position.set(-.18, 0, 0); rR.visible = false; }],
    ["Ligar o vácuo", "A bomba retira o ar do kitassato. A pressão atmosférica, maior do lado de fora, empurra o líquido pelo papel.", 2, k => { ar.ligar(true); }],
    ["Verter a mistura: a filtração é muito mais rápida", "Bom para sólidos finos ou quando a filtração comum demoraria demais. O sólido forma uma torta seca no papel.", 6, k => { ar.ligar(true); const u = ease(seg(k, 0, .15)); bq.rotation.z = -u * .95; bq.position.set(-.18 + u * .05, u * .18, 0); jato.ligar(k > .12 && k < .8); pinga.ligar(k > .15 && k < .95); bq.camadas([[0, .07 * (1 - ease(seg(k, .12, .8))), "#bba684", .55]]); kit_.camadas([[0, .06 * ease(seg(k, .2, 1)), "#cfe6f3", .45]]); torta.scale.y = .01 + ease(seg(k, .2, 1)); rR.visible = k > .4; }],
    ["Desligar o vácuo (antes, soltar a mangueira)", "Primeiro se desconecta a mangueira e só depois se desliga a bomba, para a água da trompa não voltar para o kitassato.", 2, k => { ar.ligar(false); pinga.ligar(false); jato.ligar(false); bq.rotation.z = 0; bq.position.set(-.18, 0, 0); }]
  ] };
};

C.centrifugacao = (K, sangue = false) => {
  /* centrífuga do LABQUIM: os tubos entram nos furos do rotor (ângulo fixo), que gira à vista sob a tampa de vidro */
  mesa(K); const cen = K.peca("centrifuga", 0, 0, 0, { op: { leitura: "3000" } }), T = K.tam(cen), est = K.peca("estante", -.28, 0, .02);
  let rotor = null; cen.traverse(o => { if (!rotor && o.isGroup && o.children.length >= 11 && Math.abs(o.position.y - .18) < .002 && Math.abs(o.position.z + .035) < .002) rotor = o; });
  if (!rotor) { rotor = new THREE.Group(); rotor.position.y = T.y - .02; K.add(rotor); }
  /* a cúpula de vidro esconde os tubos atrás dela: nesta cena ela fica oculta para mostrar o rotor */
  const tampaVidro = new THREE.MeshPhysicalMaterial({ color: 0xe4edf2, transparent: true, opacity: .16, roughness: .05, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  cen.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === "LatheGeometry" && o.material && (o.material.transparent || o.material.transmission > 0) && o.position.y > .17) { o.material = tampaVidro; o.visible = false; } });
  const R = .07, INC = .75, ESC = .65, FUNDO = -.004, ANG = [0, Math.PI];   // dois tubos em furos opostos
  const furos = ANG.map(a => { const h = new THREE.Group(); h.rotation.y = -a; rotor.add(h); return h; });
  const borrao = new THREE.Mesh(new THREE.RingGeometry(.03, .09, 48), new THREE.MeshBasicMaterial({ color: 0xc9d2da, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  borrao.rotation.x = -Math.PI / 2; borrao.position.y = .03; rotor.add(borrao);
  const tubos = [0, 1].map(i => K.vaso("tubo", 0, 0, 0));
  const camT = (t, f) => { if (sangue) t.camadas(f < .02 ? [[0, .1, "#8c1c24", .95]] : [[0, .1 * (.44 + .56 * (1 - f)), "#8c1c24", .95], [.1 * (.44 + .56 * (1 - f)), .1 * (.45 + .56 * (1 - f)) + .001 * f * 5, "#f4efe4", .95], [.1 * (.45 + .56 * (1 - f)), .1, "#e9c349", .85 * f + .1]]);
    else t.camadas(f < .02 ? [[0, .1, "#b18a62", .7]] : [[0, .012 * f, "#8a5a32", .98], [.012 * f, .1, f > .9 ? "#d6ebf5" : "#b18a62", .7 - .3 * f]]); };
  const posEst = i => new V3(-.28 - .09 + i * .072, .012, .02), posFim = i => new V3((i ? 1 : -1) * .05 + .12, 0, .1);
  const soltar = t => { if (t.parent !== K.g) K.g.attach(t); t.rotation.set(0, 0, 0); };
  const encaixar = (t, i) => { if (t.parent !== furos[i]) furos[i].add(t); t.position.set(R, FUNDO, 0); t.rotation.set(0, 0, INC); t.scale.setScalar(ESC); };
  const sobreFuro = i => { rotor.rotation.y = 0; rotor.updateWorldMatrix(true, true); const p = furos[i].localToWorld(new V3(R, 0, 0)); return K.g.worldToLocal(p).add(new V3(0, .1, 0)); };
  const rl = sangue ? [K.rotulo("plasma (≈55%)", .12, T.y + .16, 0), K.rotulo("leucócitos e plaquetas (camada fina)", .14, T.y + .12, 0), K.rotulo("hemácias (≈44%): mais densas, no fundo", .14, T.y + .08, 0)] : [K.rotulo("líquido clarificado", .1, T.y + .14, 0), K.rotulo("argila compactada no fundo", .1, T.y + .08, 0)];
  const rpm = K.rotulo("3000 rpm · 5 min", 0, T.y + .12, 0), girando = K.rotulo("↻ o rotor gira e empurra o mais denso para o fundo do tubo", 0, T.y + .17, 0);
  const VOLTAS = 14, sCurva = k => k * k * k * (k * (6 * k - 15) + 10);   // acelera, mantém e freia: termina parado no ângulo inicial
  return { titulo: sangue ? "Centrifugação do sangue" : "Centrifugação: água e argila", passos: [
    [sangue ? "Colher o sangue em tubo com anticoagulante" : "Colocar a suspensão nos tubos", sangue ? "Sem anticoagulante o sangue coagula. Com ele, as células ficam suspensas no plasma: é uma mistura heterogênea que parece homogênea." : "A argila é tão fina que demoraria horas ou dias para sedimentar sozinha.", 2.5, k => { rotor.rotation.y = 0; borrao.material.opacity = 0; rpm.visible = girando.visible = false; rl.forEach(r => r.visible = false); tubos.forEach((t, i) => { soltar(t); t.position.copy(posEst(i)); t.scale.setScalar(1); t.visible = true; camT(t, 0); }); }],
    ["Equilibrar: tubos iguais em furos opostos do rotor", "A centrífuga gira muito rápido. Massas iguais em lados opostos evitam vibração e acidentes. O rotor de ângulo fixo segura os tubos inclinados.", 3.5, k => { tubos.forEach((t, i) => { const u = ease(seg(k, i * .3, .55 + i * .3)); if (u > .97) { encaixar(t, i); return; } soltar(t); const acima = sobreFuro(i); t.position.copy(posEst(i).lerp(acima, u)); t.scale.setScalar(1 - (1 - ESC) * u); }); }],
    ["Fechar a tampa e centrifugar", "Girando, cada partícula sente uma aceleração centenas de vezes maior que a gravidade: as mais densas vão rapidamente para o fundo do tubo, que fica do lado de fora do rotor. (Aqui a tampa some só para você ver o rotor; na vida real ela fica fechada e nunca se abre com o rotor girando.)", 6, k => { tubos.forEach((t, i) => { encaixar(t, i); camT(t, ease(seg(k, .1, .85))); }); const v = sCurva(k); rotor.rotation.y = v * VOLTAS * 2 * Math.PI; const vel = 30 * k * k * (1 - k) * (1 - k); borrao.material.opacity = Math.min(.55, vel * .4); rpm.visible = girando.visible = k > .05 && k < .97; }],
    ["Abrir e retirar os tubos: as fases estão separadas", sangue ? "Resultado: plasma amarelado em cima, uma camada fina de leucócitos e plaquetas, e as hemácias no fundo. O hematócrito é a porcentagem de hemácias." : "Resultado: o sólido compactado no fundo e o líquido limpo em cima, que pode ser retirado com a pipeta.", 3, k => { rotor.rotation.y = 0; borrao.material.opacity = 0; rpm.visible = girando.visible = false; tubos.forEach((t, i) => { camT(t, 1); const u = ease(k); if (u < .02) { encaixar(t, i); return; } soltar(t); t.position.copy(sobreFuro(i).lerp(posFim(i), u)); t.scale.setScalar(ESC + (1 - ESC) * u); }); rl.forEach(r => r.visible = k > .6); }]
  ] };
};

C.evaporacao = (K, salina = false) => {
  mesa(K); let cap, fogo = () => {}, sol = null;
  if (salina) { const tanque = K.caixaM(.4, .02, .25, 0x8a7a66, 0, 0, 0); cap = { camadas: cs => { agua.visible = cs.length > 0; if (cs.length) agua.scale.y = Math.max(.02, cs[0][1] / .02); } }; var agua = K.add(new THREE.Mesh(new THREE.BoxGeometry(.38, .02, .23), matLiquido("#6fb7d8", .6))); agua.position.y = .03;
    sol = K.add(new THREE.Mesh(new THREE.SphereGeometry(.04, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd24a }))); sol.position.set(-.25, .35, -.2); }
  else { K.peca("tripe", 0, 0, 0); K.peca("tela", 0, .2, 0); const b = K.peca("bico-bunsen", 0, 0, 0); fogo = K.chamas(b); cap = K.vaso("capsula", 0, .205, 0, { s: 1.15 }); }
  const y0 = salina ? .022 : .209, Rc = salina ? .18 : .03;
  const crist = K.lote("nacl", salina ? 300 : 110, () => { const a = rnd() * 6.3, r = rnd() * Rc; return { pos: new V3(salina ? (rnd() - .5) * .36 : Math.cos(a) * r, y0 + (salina ? .002 : r * .25), salina ? (rnd() - .5) * .21 : Math.sin(a) * r), s: salina ? .006 : .0042, v: rnd() }; });
  /* cristais com leve tom azulado e brilho: na porcelana branca, sal branco sumiria */
  crist.material = new THREE.MeshPhysicalMaterial({ color: 0xd6e4f0, roughness: .12, clearcoat: 1, emissive: 0x1d3550, emissiveIntensity: .18 });
  const vap = K.efeito(vapor(salina ? .15 : .03, salina ? .04 : .23, salina ? .14 : .1, salina ? 30 : 20, salina ? .5 : 1));
  const capFim = new V3(.2, 0, .13), noCap = (pp, u) => { if (salina || u <= 0) return pp; const off = pp.clone().sub(new V3(0, .205, 0)).divideScalar(1.15); cap.updateMatrixWorld(true); return K.g.worldToLocal(cap.localToWorld(off)); };
  const rS = K.rotulo("cristais de sal (o soluto fica)", 0, salina ? .1 : .27, .05), rV = K.rotulo("vapor de água (o solvente sai)", .05, salina ? .2 : .34, 0);
  K.anims.push(() => { vap.visible = !!K.S.evap; });
  return { titulo: salina ? "Salina: evaporação da água do mar" : "Evaporação: água com sal", passos: [
    [salina ? "Represar a água do mar em tanques rasos" : "Colocar a solução na cápsula de porcelana", salina ? "Tanques rasos e largos têm muita superfície em contato com o ar e o sol: a evaporação fica mais rápida." : "A solução de água com sal é homogênea: o sal está dissolvido e não pode ser filtrado.", 2.5, k => { K.S.evap = false; fogo(false); cap.camadas([[0, .02 * ease(k), "#a9d8f5", .55]]); crist.mover((i, p) => ({ pos: p.pos, s: 0 })); rS.visible = rV.visible = false; }],
    [salina ? "Sol e vento evaporam a água" : "Aquecer: a água evapora", salina ? "A água evapora abaixo da temperatura de ebulição (evaporação é na superfície, ebulição é no líquido todo). O sal não evapora." : "O solvente passa para vapor e sai; a solução fica cada vez mais concentrada.", 6, k => { K.S.evap = true; fogo(true); cap.camadas([[0, .02 * (1 - .85 * ease(k)), "#a9d8f5", .55]]); rV.visible = k > .2; crist.mover((i, p) => ({ pos: p.pos, s: p.v < ease(seg(k, .55, 1)) * .7 ? p.s : 0 })); }],
    ["O sal cristaliza", "Quando a solução fica saturada, o excesso de sal forma cristais cúbicos de NaCl. Assim se obtém o sal de cozinha nas salinas do Rio Grande do Norte.", 3, k => { K.S.evap = k < .5; fogo(k < .5); if (!salina) { cap.position.set(0, .205, 0); cap.rotation.set(0, 0, 0); } cap.camadas([]); crist.mover((i, p) => ({ pos: p.pos, s: p.v < .7 + .3 * ease(k) ? p.s : 0 })); rS.visible = k > .3; if (!salina) rS.position.set(0, .27, .05); }]
  ].concat(salina ? [] : [["Resultado: o sal sólido fica na cápsula", "Com a pinça e a luva térmica, a cápsula sai do fogo para esfriar sobre a mesa. Toda a água foi embora como vapor; o que sobrou são os cristais de sal: o soluto recuperado. Atenção: a cápsula quente parece fria, mas queima.", 3.5, k => { K.S.evap = false; fogo(false); rV.visible = false; const u = ease(k); cap.position.set(lerp(0, capFim.x, u), lerp(.205, capFim.y, u) + Math.sin(u * PI) * .08, lerp(0, capFim.z, u)); cap.rotation.set(.55 * u, 0, 0); crist.mover((i, p) => ({ pos: noCap(p.pos, u), s: p.s })); rS.visible = k > .7; rS.position.set(capFim.x, .12, capFim.z + .02); rS.visible = k > .7; }]]), extra: { sol } };
};

C.cristalizacao = K => {
  mesa(K); const banho = K.peca("banho-maria", -.15, 0, 0), bq = K.vaso("bequer", .12, 0, 0, { s: 1.3 }), termo = K.peca("termometro", .14, .03, 0, { rz: -.2, s: .6 });
  const gelo = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .05, 40, 1, true), K.M.vidro())); gelo.position.set(.12, .025, 0);
  const agulhas = K.lote("kno3", 120, () => { const a = rnd() * 6.3, r = rnd() * .04; return { pos: new V3(.12 + Math.cos(a) * r, .01 + rnd() * .01, Math.sin(a) * r), rot: new THREE.Euler(rnd() * 2, rnd() * 6, rnd()), s: .007, v: rnd() }; });
  const tT = K.rotulo("", 0, 0, 0); const rK = K.rotulo("KNO₃ cristaliza (solubilidade cai muito ao esfriar)", .12, .16, 0), rN = K.rotulo("NaCl continua dissolvido", .12, .13, 0);
  const temp = [K.rotulo("80 °C", .2, .14, 0), K.rotulo("20 °C", .2, .14, 0), K.rotulo("5 °C", .2, .14, 0)];
  return { titulo: "Cristalização fracionada: KNO₃ e NaCl", passos: [
    ["Dissolver a mistura em água quente", "A 80 °C, 100 g de água dissolvem cerca de 169 g de KNO₃ e 38 g de NaCl: tudo fica em solução.", 3, k => { bq.camadas([[0, .075, "#e8f4fb", .5]]); agulhas.mover((i, p) => ({ pos: p.pos, s: 0 })); temp.forEach((r, i) => r.visible = i === 0); gelo.visible = false; rK.visible = rN.visible = false; }],
    ["Resfriar lentamente", "A solubilidade do KNO₃ cai muito com a temperatura (32 g a 20 °C); a do NaCl quase não muda (36 g). O excesso de KNO₃ cristaliza.", 6, k => { gelo.visible = k > .5; temp.forEach((r, i) => r.visible = i === (k < .5 ? 1 : 2)); agulhas.mover((i, p) => ({ pos: p.pos, s: p.v < ease(k) ? p.s : 0 })); rK.visible = k > .4; }],
    ["Filtrar os cristais", "Os cristais de KNO₃ ficam no papel; o NaCl permanece no filtrado. Recristalizar de novo aumenta a pureza.", 3, k => { rN.visible = k > .2; }]
  ] };
};

/* destilação: as posições vêm da montagem guiada (destilacao.js), com o erlenmeyer vazio para encher */
C.destilacao = (K, PLANO, modo = "simples") => {
  mesa(K, .9, .45); const T = {}, P = {};
  for (const p of PLANO) { const o = p.id === "erlenmeyer" ? K.L.assentar(K.L.peca("erlenmeyer", { nivel: 0 }), "erlenmeyer") : K.L.construir(p.id); P[p.id] = o; T[p.id] = o.userData.tamanho; }
  for (const p of PLANO) { const q = p.pos(T), o = P[p.id]; o.position.set(q.x || 0, q.y || 0, q.z || 0); o.rotation.set(0, q.ry || 0, q.rz || 0); K.add(o); }
  const b = P["balao-destilacao"], m = P.manta, c = P.condensador, e = P.erlenmeyer, bb = new THREE.Box3().setFromObject(b), cb = new THREE.Box3().setFromObject(c), eb = new THREE.Box3().setFromObject(e);
  const cx = (bb.min.x + bb.max.x) / 2 - (bb.max.x - bb.min.x) / 2 + T["balao-destilacao"].z / 2, yC = bb.min.y + T["balao-destilacao"].z / 2 * .9;
  const liqE = new THREE.Group(); e.add(liqE); let chE = -1; const encher = h => { const kk = Math.round(h * 2000); if (kk === chE) return; chE = kk; liqE.children.slice().forEach(o => { liqE.remove(o); o.geometry.dispose(); }); if (h > .001) { const l = K.base.liquido(PERFIS.erlenmeyer, h, modo === "fracionada" ? "#dff3ff" : "#cfe9fb"); l.position.copy(e.children[0].position); liqE.add(l); } };
  const bolhas = K.fluxo([[cx, yC - .02, 0], [cx + .005, yC + .01, .005], [cx - .004, yC + .03, 0]], { n: 30, cor: 0xffffff, r: .0022, vel: .9, op: .6 });
  const fim = new V3(cb.max.x - .004, cb.min.y + .01, 0), inicio = new V3(cb.min.x + .01, cb.max.y - .01, 0);
  const vap = K.fluxo([[cx, yC + .04, 0], [cx, bb.max.y - .03, 0], [inicio.x, inicio.y, 0], [fim.x, fim.y, 0]], { n: 50, cor: 0xffffff, r: .003, vel: .35, op: .35 });
  const pinga = K.fluxo([[fim.x, fim.y, 0], [fim.x, eb.min.y + .02, 0]], { n: 8, r: .0022, vel: 1, gota: true });
  /* água de resfriamento: mangueira entra embaixo, enche a camisa do condensador subindo (contracorrente) e sai em cima */
  const dirC = inicio.clone().sub(fim).normalize(), pB = fim.clone().addScaledVector(dirC, .03), pA = inicio.clone().addScaledVector(dirC, -.03);
  const camisa = K.fluxo([[pB.x, pB.y, 0], [(pB.x + pA.x) / 2, (pB.y + pA.y) / 2, 0], [pA.x, pA.y, 0]], { cor: 0x5fb8f0, r: .0095, vel: .25, op: .5, jato: true });
  const mEnt = K.fluxo([[pB.x + .09, .004, .09], [pB.x + .05, pB.y * .5, .07], [pB.x, pB.y - .006, .012]], { cor: 0x3d9be0, r: .0042, vel: .5, op: .9, jato: true });
  const mSai = K.fluxo([[pA.x, pA.y + .006, .012], [pA.x + .02, pA.y + .05, .06], [pA.x + .12, .02, .14]], { cor: 0x3d9be0, r: .0042, vel: .5, op: .9, jato: true });
  const agua = { ligar: v => { camisa.ligar(v); mEnt.ligar(v); mSai.ligar(v); } };
  /* só a cavidade da manta brilha (resistência aquecida), não o corpo todo */
  const brilho = K.add(new THREE.Mesh(new THREE.SphereGeometry(T["balao-destilacao"].z / 2 * 1.08, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a1f, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false })));
  brilho.position.set(cx, yC, 0); const luzM = new THREE.PointLight(0xff7a2a, 0, .16); luzM.position.set(cx, yC - .03, 0); K.add(luzM);
  const brilhoManta = v => { brilho.material.opacity = Math.min(.75, v * .55); brilho.visible = v > .01; luzM.intensity = v * .18; };
  const tempR = [K.rotulo("", 0, 0, 0)], rT = K.rotulo(modo === "fracionada" ? "termômetro: 78 °C (vapor rico em etanol)" : "termômetro na saída do vapor: 100 °C", cx + .05, bb.max.y + .1, 0);
  const rC = K.rotulo("condensador: água fria entra por baixo e sai por cima", (cb.min.x + cb.max.x) / 2 + .06, (cb.min.y + cb.max.y) / 2 + .05, 0), rD = K.rotulo(modo === "arraste" ? "destilado: hidrolato (água) + óleo essencial por cima" : modo === "vacuo" ? "destilado: água do suco" : modo === "fracionada" ? "destilado: etanol ≈ 95%" : "destilado: água pura", fim.x + .07, eb.max.y, 0), rR = K.rotulo(modo === "arraste" ? "no balão: cascas sem óleo" : modo === "vacuo" ? "resíduo: suco concentrado" : modo === "fracionada" ? "resíduo: rico em água" : "resíduo: sal concentrado no balão", cx - .1, yC + .02, 0);
  const titulo = modo === "arraste" ? "Destilação por arraste de vapor: óleo essencial da casca de laranja" : modo === "vacuo" ? "Destilação a vácuo: a água sai do suco a cerca de 60 °C" : modo === "fracionada" ? "Destilação fracionada: água e etanol" : modo === "cachaca" ? "Destilação do mosto (cachaça), em escala de laboratório" : "Destilação simples: água e sal";
  const passos = [
    ["Conferir a montagem", "Balão com a mistura e pedras de ebulição, termômetro na altura da saída lateral, condensador inclinado e coletor embaixo. O sistema nunca fica totalmente fechado.", 2.5, k => { brilhoManta(0); bolhas.ligar(false); vap.ligar(false); pinga.ligar(false); agua.ligar(false); encher(0); [rT, rC, rD, rR].forEach(r => r.visible = false); }],
    ["Abrir a água do condensador", "A água entra por baixo e sai por cima: assim o tubo fica sempre cheio e o resfriamento é melhor (contracorrente).", 2, k => { agua.ligar(true); rC.visible = k > .2; }],
    ["Ligar a manta e aquecer até ferver", modo === "simples" ? "Só a água ferve (a 100 °C, um pouco mais com o sal dissolvido). O sal não evapora nessa temperatura." : "O componente mais volátil (etanol, 78 °C) passa mais para o vapor.", 4, k => { agua.ligar(true); brilhoManta(.2 + ease(k)); bolhas.ligar(k > .5); rC.visible = false; }],
    ["O vapor sobe, condensa e pinga no coletor", modo === "fracionada" ? "Na coluna de fracionamento, o vapor condensa e evapora várias vezes: cada vez fica mais rico em etanol. Mas a mistura com 95,6% de etanol é azeotrópica e não se separa mais." : "No condensador o vapor perde calor para a água fria e volta a ser líquido: é a condensação. O líquido que sai é o destilado.", 7, k => { agua.ligar(true); brilhoManta(1.2); bolhas.ligar(true); vap.ligar(true); pinga.ligar(k > .2); encher(.045 * ease(seg(k, .2, 1))); rT.visible = k > .1; }],
    ["Desligar antes de secar o balão", "Nunca se destila até a secura: o resíduo pode superaquecer e o vidro trincar. Resultado: destilado no erlenmeyer e resíduo no balão.", 3, k => { brilhoManta(1.2 * (1 - ease(k))); bolhas.ligar(k < .4); vap.ligar(k < .5); pinga.ligar(k < .6); rD.visible = rR.visible = k > .5; rT.visible = false; }]
  ];
  if (modo === "vacuo") {
    const bx = Math.min(fim.x + .08, .36), bz = .15, bomba = new THREE.Group(); K.add(bomba); bomba.position.set(bx, 0, bz);
    const corpo = new THREE.Mesh(new THREE.BoxGeometry(.11, .06, .07), new THREE.MeshStandardMaterial({ color: 0x2c64b0, roughness: .45, metalness: .2 })); corpo.position.y = .03; bomba.add(corpo);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(.024, .024, .07, 28), new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: .35, metalness: .7 })); motor.rotation.z = PI / 2; motor.position.set(-.01, .082, 0); bomba.add(motor);
    const mostr = new THREE.Mesh(new THREE.CylinderGeometry(.017, .017, .006, 32), new THREE.MeshStandardMaterial({ color: 0xf7f7f2, roughness: .4 })); mostr.rotation.x = PI / 2; mostr.position.set(.032, .04, .037); bomba.add(mostr);
    const ponteiro = new THREE.Mesh(new THREE.BoxGeometry(.0018, .014, .001), new THREE.MeshBasicMaterial({ color: 0xd21f1f })); ponteiro.geometry.translate(0, .006, 0); ponteiro.position.set(.032, .04, .041); bomba.add(ponteiro);
    const ini = new V3(fim.x + .006, fim.y - .004, 0), curva = new THREE.CatmullRomCurve3([ini, new V3(ini.x + .05, ini.y + .01, .03), new V3(bx - .07, .09, bz - .02), new V3(bx - .055, .05, bz)]);
    K.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 40, .0045, 10), new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: .6, transparent: true, opacity: .85 })));
    const ar = K.fluxo(curva.getPoints(6).map(v => [v.x, v.y, v.z]), { n: 16, cor: 0xe4f1ff, r: .0017, vel: .7, op: .45 });
    const pr = ["1,0 atm (pressão ambiente)", "0,5 atm", "0,2 atm: a água ferve a ≈ 60 °C"].map(t => K.rotulo("manômetro: " + t, bx, .15, bz)), mostraP = n => pr.forEach((r, q) => r.visible = q === n);
    const rB = K.rotulo("bomba de vácuo: retira o ar", bx, .25, bz); let ang = 0;
    const ligB = v => { K.S.bomba = v; ar.ligar(v); }, gira = a => { ang = a; ponteiro.rotation.z = a; };
    K.anims.push(t => { bomba.position.y = K.S.bomba ? Math.sin(t * 80) * .0007 : 0; });
    rT.visible = false; const rT2 = K.rotulo("termômetro: ≈ 60 °C (e não 100 °C)", cx + .05, bb.max.y + .1, 0);
    const o = passos.slice(), w = (f, g) => k => { f(k); g(k); };
    passos.splice(0, passos.length,
      ["Conferir a montagem para vácuo", "Balão de fundo redondo próprio para vácuo e sem trincas, agitação magnética (pedras de ebulição funcionam mal no vácuo), coletor vedado e mangueira grossa até a bomba. Óculos e tela de proteção: vidro trincado pode implodir.", 3, w(o[0][3], k => { ligB(false); mostraP(0); gira(0); rB.visible = k > .3; rT2.visible = false; })],
      ["Abrir a água do condensador", o[1][1], 2, w(o[1][3], k => { rB.visible = false; })],
      ["Ligar a bomba e baixar a pressão", "A bomba retira o ar de dentro do sistema: a pressão cai de 1,0 para cerca de 0,2 atm. Por isso, aqui o sistema precisa ficar vedado, ao contrário da destilação simples.", 4, k => { agua.ligar(true); ligB(true); gira(-ease(k) * 2.2); mostraP(k < .35 ? 0 : k < .7 ? 1 : 2); rB.visible = true; }],
      ["Aquecer: a água ferve a cerca de 60 °C", "Com menos pressão empurrando a superfície do líquido, as moléculas escapam mais fácil: a água ferve a cerca de 60 °C. O suco (ou um remédio, uma vitamina) não queima nem perde o aroma.", 4, w(o[2][3], k => { ligB(true); gira(-2.2); mostraP(2); rB.visible = false; rT2.visible = k > .4; })],
      ["O vapor condensa e pinga no coletor", "No condensador o vapor perde calor para a água fria e vira líquido de novo, mesmo a só 60 °C. É assim que se concentra suco, leite e extratos na indústria.", 7, w(o[3][3], k => { ligB(true); rT.visible = false; rT2.visible = true; mostraP(2); })],
      ["Desligar, esfriar e só depois deixar o ar entrar", "Desligar a manta e esperar esfriar. Depois, deixar o ar entrar devagar (quebrar o vácuo) e só então desligar a bomba. Resultado: água no coletor e suco concentrado no balão.", 4, w(o[4][3], k => { ligB(k < .6); gira(-2.2 * (1 - ease(seg(k, .6, 1)))); mostraP(k < .6 ? 2 : k < .85 ? 1 : 0); rT2.visible = false; })]);
  }
  if (modo === "arraste") {
    const gx = cx - .2, gz = .05, chG = chapaQ(K, gx, gz), ger = K.vaso("erlenmeyer", gx, .034, gz); ger.camadas([[0, .06, "#cfe9fb", .45]]);
    const bolG = K.fluxo([[gx, .045, gz], [gx + .004, .07, gz], [gx - .003, .09, gz]], { n: 18, cor: 0xffffff, r: .0022, vel: .9, op: .6 });
    const topoG = new V3(gx, .034 + .14, gz), curva = new THREE.CatmullRomCurve3([topoG, new V3(gx, .27, gz), new V3(cx - .03, .27, .02), new V3(cx - .006, bb.max.y - .05, .004), new V3(cx - .004, yC - .015, 0)]);
    K.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 50, .0042, 10), K.M.vidro()));
    const vapT = K.fluxo(curva.getPoints(7).map(v => [v.x, v.y, v.z]), { n: 26, cor: 0xffffff, r: .0028, vel: .5, op: .4 });
    const casca = new THREE.InstancedMesh(new THREE.BoxGeometry(.012, .0025, .008), new THREE.MeshStandardMaterial({ color: 0xf08a12, roughness: .6 }), 18), d = new THREE.Object3D();
    for (let i = 0; i < 18; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * T["balao-destilacao"].z * .32; d.position.set(cx + Math.cos(a) * r, yC - .012 + rnd() * .02, Math.sin(a) * r); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.updateMatrix(); casca.setMatrixAt(i, d.matrix); } K.add(casca);
    const oleoE = new THREE.Group(); e.add(oleoE); let chO = -1; const oleo = (h, ho) => { const kk = Math.round(h * 2000) * 100 + Math.round(ho * 4000); if (kk === chO) return; chO = kk; oleoE.children.slice().forEach(o => { oleoE.remove(o); o.geometry.dispose(); }); if (ho > .0006) { const l = K.base.liquido(PERFIS.erlenmeyer, h + ho, "#f2b21b", h); l.position.copy(e.children[0].position); oleoE.add(l); } };
    const rG = K.rotulo("gerador de vapor: só água", gx, .3, gz), rCa = K.rotulo("cascas de laranja: o óleo está nelas", cx - .11, yC + .07, 0); rT.visible = false;
    const rT3 = K.rotulo("termômetro: ≈ 99 °C (água e óleo juntos)", cx + .05, bb.max.y + .1, 0), so = () => { [rG, rCa, rT3, rD, rR, rC, rT].forEach(r => r.visible = false); };
    const ferve = v => { chG.calor(v ? .8 : 0); bolG.ligar(v); vapT.ligar(v); };
    passos.splice(0, passos.length,
      ["Conferir a montagem", "À esquerda, o gerador de vapor só com água. O vapor vai por um tubo até o balão com as cascas de laranja. Depois vem o condensador e o coletor. Nada fica totalmente fechado.", 3, k => { so(); brilhoManta(0); bolhas.ligar(false); vap.ligar(false); pinga.ligar(false); agua.ligar(false); ferve(false); encher(0); oleo(0, 0); rG.visible = k > .2; rCa.visible = k > .4; }],
      ["Abrir a água do condensador", "Água fria entrando por baixo e saindo por cima: o condensador fica sempre cheio e resfria bem.", 2, k => { so(); agua.ligar(true); rC.visible = k > .2; }],
      ["Aquecer o gerador: o vapor atravessa as cascas", "O vapor de água quente passa entre as cascas e aquece as glândulas de óleo. O óleo da laranja (limoneno) é volátil e imiscível com a água.", 4, k => { so(); agua.ligar(true); ferve(k > .2); brilhoManta(.3); bolhas.ligar(k > .5); rCa.visible = true; }],
      ["O vapor arrasta o óleo e condensa", "Água e óleo, juntos, fervem a cerca de 99 °C, abaixo de 100 °C: as pressões de vapor se somam. Assim o limoneno, que sozinho ferveria a 176 °C, sai sem se decompor.", 7, k => { so(); agua.ligar(true); ferve(true); brilhoManta(.3); bolhas.ligar(true); vap.ligar(true); pinga.ligar(k > .15); const u = ease(seg(k, .15, 1)); encher(.04 * u); oleo(.04 * u, .005 * u); rT3.visible = k > .1; }],
      ["Resultado: o óleo boia sobre a água", "No coletor ficam duas fases: o hidrolato (água com um pouco de aroma) embaixo e o óleo essencial, menos denso, por cima. Um funil de separação termina o serviço.", 3, k => { so(); ferve(false); brilhoManta(0); bolhas.ligar(false); vap.ligar(false); pinga.ligar(k < .4); agua.ligar(k < .6); encher(.04); oleo(.04, .005); rD.visible = rR.visible = k > .4; }]);
  }
  return { titulo, passos };
};

C.cachaca = K => {
  mesa(K, 1, .5); const cobre = new THREE.MeshStandardMaterial({ color: 0xc87533, metalness: .9, roughness: .28 }), madeira = new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: .8 });
  const forno = K.caixaM(.2, .1, .2, 0x8b4b3a, -.28, 0, 0, { roughness: 1 }); const brasa = K.add(new THREE.Mesh(new THREE.BoxGeometry(.12, .03, .01), new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xff3b10, emissiveIntensity: 0 }))); brasa.position.set(-.28, .04, .101);
  const panela = K.add(K.base.lathe([[0, 0], [.08, 0], [.095, .04], [.095, .1], [.06, .13], [.025, .14], [0, .14]], cobre, 48)); panela.position.set(-.28, .1, 0);
  const capelo = K.add(K.base.lathe([[0, 0], [.025, 0], [.05, .03], [.05, .06], [.03, .09], [0, .095]], cobre, 40)); capelo.position.set(-.28, .24, 0);
  const alonga = K.add(K.base.tubo([-.25, .31, 0], [.12, .24, 0], .01, cobre));
  const barril = K.add(K.base.lathe([[0, 0], [.09, 0], [.1, .08], [.09, .17], [0, .17]], madeira, 40)); barril.position.set(.18, 0, 0);
  const serp = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(40)].map((_, i) => new V3(.18 + Math.cos(i * .8) * .05, .16 - i * .0035, Math.sin(i * .8) * .05))), 120, .006, 8);
  const sm = K.add(new THREE.Mesh(serp, cobre)); sm.visible = false;
  const bica = K.add(K.base.tubo([.26, .03, 0], [.32, .03, 0], .005, cobre));
  const garrafas = ["cabeça", "coração", "cauda"].map((n, i) => { const v = K.vaso("erlenmeyer", .36 + i * .1, 0, .12); v.rotulo = K.rotulo(n, .36 + i * .1, .17, .12); return v; });
  const vap = K.fluxo([[-.28, .2, 0], [-.28, .3, 0], [.12, .24, 0], [.18, .16, 0]], { n: 40, cor: 0xffffff, r: .004, vel: .3, op: .3 }), pinga = K.fluxo([[.32, .03, 0], [.34, .01, .04]], { n: 8, r: .0025, vel: 1, gota: true });
  const rB = K.rotulo("alambique de cobre: o mosto fermentado ferve", -.28, .4, 0), rS = K.rotulo("serpentina dentro de água fria: condensa", .18, .25, 0);
  const encher = (i, h) => garrafas[i].camadas(h > .001 ? [[0, h, i === 1 ? "#f3f0e0" : "#e6e9ea", .5]] : []);
  return { titulo: "Alambique: destilação do mosto da cana", passos: [
    ["Encher o alambique com o mosto fermentado", "O mosto é o caldo de cana fermentado pelas leveduras: tem água, etanol (cerca de 8%) e muitas outras substâncias.", 2.5, k => { brasa.material.emissiveIntensity = 0; vap.ligar(false); pinga.ligar(false); garrafas.forEach((g, i) => { encher(i, 0); g.rotulo.visible = false; }); rB.visible = rS.visible = false; }],
    ["Aquecer: o vapor sobe pelo capelo e pela alonga", "O etanol (78 °C) e outros voláteis evaporam mais que a água. O cobre ajuda a retirar compostos de enxofre de cheiro ruim.", 4, k => { brasa.material.emissiveIntensity = ease(k) * 1.4; vap.ligar(k > .4); rB.visible = k > .2; }],
    ["Separar a cabeça (primeira fração)", "A cabeça sai primeiro e concentra os mais voláteis, como o metanol e o acetaldeído, que são tóxicos: é descartada.", 3, k => { vap.ligar(true); pinga.ligar(true); encher(0, .03 * ease(k)); garrafas[0].rotulo.visible = true; rS.visible = true; }],
    ["Recolher o coração", "O coração é a fração do meio, a cachaça propriamente dita. A temperatura do vapor vai subindo durante a destilação.", 4, k => { encher(1, .05 * ease(k)); garrafas[1].rotulo.visible = true; }],
    ["Separar a cauda e parar", "A cauda tem pouco etanol e compostos menos voláteis. Ela também é separada. Produzir destilado em casa é perigoso e proibido sem registro: aqui é só simulação.", 3, k => { encher(2, .025 * ease(k)); garrafas[2].rotulo.visible = true; brasa.material.emissiveIntensity = 1.4 * (1 - ease(k)); pinga.ligar(k < .8); vap.ligar(k < .7); }]
  ] };
};

C.petroleo = K => {
  mesa(K, 1.1, .6); const aco = new THREE.MeshStandardMaterial({ color: 0xb8c0c7, metalness: .85, roughness: .35, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false });
  const H = .9, R = .085, torre = K.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 48, 1, true), aco)); torre.position.set(0, H / 2 + .05, 0);
  K.add(K.base.cil(R, R, .05, new THREE.MeshStandardMaterial({ color: 0x5b6168, metalness: .8 }), 0)); K.add(K.base.cil(R * .3, R * .9, .04, new THREE.MeshStandardMaterial({ color: 0x5b6168, metalness: .8 }), H + .05));
  const FR = [["GLP (gases)", "abaixo de 30 °C", 0xd8ecff, .92], ["gasolina e nafta", "30 a 180 °C", 0xfff2b8, .78], ["querosene", "180 a 250 °C", 0xffd27a, .64], ["diesel", "250 a 350 °C", 0xf0a24a, .48], ["lubrificantes e parafinas", "350 a 400 °C", 0xb86a2e, .32], ["resíduo (asfalto)", "acima de 400 °C", 0x2a1c14, .1]];
  const pratos = FR.map(([n, faixa, cor, f], i) => { const y = .05 + H * f; const p = K.add(new THREE.Mesh(new THREE.CylinderGeometry(R * .98, R * .98, .006, 40), new THREE.MeshStandardMaterial({ color: 0x8a939b, metalness: .7 }))); p.position.y = y;
    const l = K.add(new THREE.Mesh(new THREE.CylinderGeometry(R * .95, R * .95, .012, 40), new THREE.MeshPhysicalMaterial({ color: cor, transparent: true, opacity: .8, roughness: .1 }))); l.position.y = y + .009; l.scale.y = .01;
    const cano = K.add(K.base.tubo([R, y + .008, 0], [R + .16, y + .008, 0], .008, new THREE.MeshStandardMaterial({ color: 0x8a939b, metalness: .8 })));
    const tq = K.add(K.base.cil(.035, .035, .05, new THREE.MeshStandardMaterial({ color: cor, roughness: .4 }), y - .02, 24, R + .2, 0)); tq.scale.y = .02;
    const r = K.rotulo(`${n} · ${faixa}`, R + .37, y + .01, 0, { h: .036 });
    const fl = K.fluxo([[R, y + .008, 0], [R + .16, y + .008, 0]], { n: 10, cor, r: .004, vel: .6, op: .9 }); return { l, tq, r, fl }; });
  const forno = K.caixaM(.22, .14, .18, 0x6d4c41, -.32, 0, 0); const chama = K.add(new THREE.Mesh(new THREE.BoxGeometry(.14, .05, .01), new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xff3b10, emissiveIntensity: 0 }))); chama.position.set(-.32, .05, .091);
  const ent = K.fluxo([[-.32, .14, 0], [-.2, .12, 0], [-R, .12, 0], [0, .12, 0]], { n: 30, cor: 0x3a2a1a, r: .006, vel: .4 });
  const vap = K.fluxo([[0, .12, 0], [.02, .4, .02], [-.02, .7, -.02], [0, .92, 0]], { n: 80, cor: 0xffffff, r: .006, vel: .2, op: .3 });
  const grad = K.rotulo("mais quente embaixo (≈400 °C) · mais frio em cima", -.25, .7, 0, { h: .036 });
  return { titulo: "Destilação fracionada do petróleo (torre de refinaria)", passos: [
    ["Aquecer o petróleo cru no forno", "O petróleo é uma mistura de milhares de hidrocarbonetos. Aquecido a cerca de 400 °C, a maior parte vira vapor.", 3, k => { chama.material.emissiveIntensity = ease(k) * 1.5; ent.ligar(k > .5); vap.ligar(false); pratos.forEach(p => { p.l.scale.y = .01; p.tq.scale.y = .02; p.r.visible = false; p.fl.ligar(false); }); grad.visible = false; }],
    ["O vapor sobe pela torre", "A torre é quente embaixo e fria em cima. Ao subir, o vapor atravessa pratos com líquido e vai esfriando.", 4, k => { ent.ligar(true); vap.ligar(true); grad.visible = k > .3; }],
    ["Cada fração condensa no prato da sua faixa", "Um hidrocarboneto condensa quando chega a uma altura em que a temperatura é menor que a sua temperatura de ebulição. Moléculas maiores condensam mais embaixo.", 7, k => { vap.ligar(true); pratos.forEach((p, i) => { const u = ease(seg(k, (5 - i) * .12, (5 - i) * .12 + .35)); p.l.scale.y = .01 + u; p.r.visible = u > .5; }); }],
    ["As frações saem pelas laterais", "Cada fração ainda é uma mistura (com uma faixa de ebulição), e não uma substância pura. Depois passa por outros processos, como craqueamento e tratamento.", 4, k => { pratos.forEach(p => { p.fl.ligar(true); p.tq.scale.y = .02 + ease(k); }); }]
  ] };
};

C.ar = K => {
  mesa(K, 1.2, .5); const azul = c => new THREE.MeshStandardMaterial({ color: c, metalness: .5, roughness: .4 });
  const filtro = K.caixaM(.1, .1, .1, 0x9aa5ad, -.5, 0, 0), comp = K.caixaM(.14, .12, .12, 0x2f6fd6, -.32, 0, 0), troc = K.add(new THREE.Mesh(new THREE.TorusKnotGeometry(.04, .008, 80, 8), azul(0x8fb7c9))); troc.position.set(-.14, .1, 0);
  const col = K.add(K.base.cil(.06, .06, .6, new THREE.MeshStandardMaterial({ color: 0xeef6fb, roughness: .9 }), 0, 40, .08, 0)); const gelo = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.064, .064, .6, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0, roughness: 1 }))); gelo.position.set(.08, .3, 0);
  const saidas = [["N₂ gasoso (−196 °C): sai no topo", .58, 0xcfd8ff], ["argônio (−186 °C): região do meio", .33, 0xead8ff], ["O₂ líquido (−183 °C): fica embaixo", .06, 0x9fc7ff]].map(([n, f, c]) => ({ r: K.rotulo(n, .38, f + .02, 0, { h: .036 }), fl: K.fluxo([[.14, f, 0], [.3, f, 0]], { n: 12, cor: c, r: .005, vel: .6 }) }));
  const dewar = K.add(K.base.cil(.04, .04, .1, new THREE.MeshStandardMaterial({ color: 0xc9ced3, metalness: .9, roughness: .2 }), 0, 30, .34, .1));
  const linha = K.fluxo([[-.6, .05, 0], [-.5, .05, 0], [-.32, .06, 0], [-.14, .1, 0], [.02, .2, 0], [.08, .2, 0]], { n: 50, cor: 0xffffff, r: .004, vel: .3, op: .5 });
  const rot = [K.rotulo("1. filtra poeira, retira CO₂ e água", -.5, .16, 0, { h: .036 }), K.rotulo("2. comprime (≈ 6 atm)", -.32, .18, 0, { h: .036 }), K.rotulo("3. resfria e expande: o ar liquefaz (≈ −196 °C)", -.14, .2, 0, { h: .036 }), K.rotulo("4. coluna de destilação criogênica", .08, .66, 0, { h: .036 })];
  return { titulo: "Destilação fracionada do ar liquefeito", passos: [
    ["Filtrar e purificar o ar", "Saem poeira, vapor de água e CO₂, que congelariam e entupiriam os tubos frios.", 2.5, k => { linha.ligar(k > .3); rot.forEach((r, i) => r.visible = i === 0); saidas.forEach(s => { s.r.visible = false; s.fl.ligar(false); }); gelo.material.opacity = 0; }],
    ["Comprimir o ar", "Comprimido, o ar esquenta; o calor é retirado em trocadores de calor.", 2.5, k => { rot.forEach((r, i) => r.visible = i <= 1); }],
    ["Resfriar e expandir: o ar vira líquido", "A expansão rápida esfria o gás (efeito Joule-Thomson). Depois de vários ciclos, o ar chega a cerca de −196 °C e liquefaz. Liquefazer não é separar: é a etapa anterior.", 4, k => { rot.forEach((r, i) => r.visible = i <= 2); gelo.material.opacity = .5 * ease(k); }],
    ["Destilar o ar líquido na coluna", "Aquecendo um pouco, cada gás evapora na sua temperatura de ebulição: o nitrogênio (o mais volátil) sai no topo, o oxigênio fica líquido embaixo e o argônio é retirado no meio.", 6, k => { rot.forEach(r => r.visible = true); saidas.forEach((s, i) => { const on = k > .2 + i * .2; s.r.visible = on; s.fl.ligar(on); }); }]
  ] };
};

C.fusao = K => {
  mesa(K); const ch = chapaQ(K, 0, 0), bq = K.vaso("bequer", 0, .034, 0, { s: 1.3 }), b2 = K.vaso("bequer", .17, 0, 0, { s: 1.1 });
  K.lote("areia", 200, () => { const a = rnd() * 6.3, r = rnd() * .04; return { pos: new V3(Math.cos(a) * r, .042 + rnd() * .012, Math.sin(a) * r), s: .0026 }; });
  const s = K.lote("enxofre", 140, () => { const a = rnd() * 6.3, r = rnd() * .04; return { pos: new V3(Math.cos(a) * r, .044 + rnd() * .016, Math.sin(a) * r), s: .003, v: rnd() }; });
  const tT = [K.rotulo("25 °C", .08, .15, 0), K.rotulo("119 °C: o enxofre funde", .08, .15, 0)], rA = K.rotulo("areia continua sólida (funde só acima de 1600 °C)", 0, .2, 0), rS = K.rotulo("enxofre solidificado", .17, .1, 0);
  const jato = K.fluxo([[.045, .13, 0], [.12, .12, 0], [.16, .04, 0]], { n: 24, cor: 0xf0b020, r: .003, vel: .8, op: .95 });
  return { titulo: "Fusão fracionada: enxofre e areia", passos: [
    ["Aquecer a mistura de sólidos", "Os dois sólidos têm temperaturas de fusão muito diferentes: enxofre ≈ 115–119 °C, areia (sílica) ≈ 1700 °C.", 3, k => { ch.calor(ease(k)); tT[0].visible = k < .6; tT[1].visible = false; s.mover((i, p) => ({ pos: p.pos })); bq.camadas([]); b2.camadas([]); jato.ligar(false); rA.visible = rS.visible = false; bq.rotation.z = 0; bq.position.set(0, .034, 0); }],
    ["O enxofre funde e a areia não", "Acima de 119 °C o enxofre vira um líquido amarelo-alaranjado. A areia continua sólida. Usar banho de óleo ou areia, e capela: o vapor de enxofre irrita e queima.", 4, k => { ch.calor(1.2); tT[1].visible = true; s.mover((i, p) => ({ pos: p.pos, s: p.v > ease(k) ? p.s : 0 })); bq.camadas([[.004, .004 + .02 * ease(k), "#f0b020", .95]]); rA.visible = k > .5; }],
    ["Verter o enxofre líquido", "O líquido escorre e solidifica ao esfriar no outro recipiente; a areia fica no primeiro.", 4, k => { tT[1].visible = false; const u = ease(seg(k, 0, .25)); bq.rotation.z = -u * .7; bq.position.set(-u * .02, .034 + u * .05, 0); jato.ligar(k > .2 && k < .9); bq.camadas([[.004, .004 + .02 * (1 - ease(seg(k, .2, .9))), "#f0b020", .95]]); b2.camadas([[0, .012 * ease(seg(k, .25, 1)), "#e8c22a", .98]]); rS.visible = k > .8; }]
  ] };
};

C.sublimacao = K => {
  mesa(K); K.peca("tripe", 0, 0, 0); K.peca("tela", 0, .2, 0); const fogo = K.chamas(K.peca("bico-bunsen", 0, 0, 0)), bq = K.vaso("bequer", 0, .204, 0), vr = K.peca("vidro-relogio", 0, .296, 0, { s: .9 });
  const gelo = [0, 1, 2].map(i => { const c = K.add(new THREE.Mesh(new THREE.BoxGeometry(.016, .014, .016), new THREE.MeshPhysicalMaterial({ color: 0xe8f6ff, transparent: true, opacity: .6, clearcoat: 1 }))); c.position.set(-.015 + i * .015, .305, (i - 1) * .006); return c; });
  K.lote("areia", 140, () => { const a = rnd() * 6.3, r = rnd() * .03; return { pos: new V3(Math.cos(a) * r, .209 + rnd() * .006, Math.sin(a) * r), s: .0024 }; });
  const iodo = K.lote("iodo", 40, () => { const a = rnd() * 6.3, r = rnd() * .03; return { pos: new V3(Math.cos(a) * r, .213 + rnd() * .006, Math.sin(a) * r), s: .003, v: rnd() }; });
  const dep = K.lote("iodo", 60, () => { const a = rnd() * 6.3, r = rnd() * .025; return { pos: new V3(Math.cos(a) * r, .293, Math.sin(a) * r), s: .0026, v: rnd() }; });
  const vap = K.efeito(vapor(.028, .215, .075, 26, 0)); vap.traverse(o => { if (o.material) o.material.color = new THREE.Color(0x9b3fd0); });
  const r1 = K.rotulo("vapor violeta de iodo (sublimação: sólido → gás)", .09, .27, 0), r2 = K.rotulo("cristais no vidro frio (deposição: gás → sólido)", .09, .33, 0), r3 = K.rotulo("areia: não sublima", .09, .22, 0);
  K.anims.push(() => { vap.visible = !!K.S.sub; });
  return { titulo: "Sublimação: iodo e areia (só virtual)", passos: [
    ["Montar o béquer na capela, com gelo sobre o vidro de relógio", "O iodo passa de sólido a vapor sem derreter quando aquecido devagar. O gelo deixa o vidro de relógio frio. Na escola, faça só no virtual: o vapor de iodo é tóxico.", 3, k => { K.S.sub = false; fogo(false); iodo.mover((i, p) => ({ pos: p.pos })); dep.mover((i, p) => ({ pos: p.pos, s: 0 })); [r1, r2, r3].forEach(r => r.visible = false); }],
    ["Aquecer brandamente", "O iodo sublima: forma um vapor violeta. A areia não sublima e fica no fundo.", 5, k => { fogo(true); K.S.sub = k > .2; iodo.mover((i, p) => ({ pos: p.pos, s: p.v > ease(k) ? p.s : 0 })); r1.visible = k > .3; r3.visible = k > .6; }],
    ["O vapor deposita no vidro frio", "Em contato com a superfície fria, o vapor volta direto a sólido (deposição, também chamada de sublimação inversa ou ressublimação). Resultado: iodo puro em cristais.", 4, k => { K.S.sub = k < .8; dep.mover((i, p) => ({ pos: p.pos, s: p.v < ease(k) ? p.s : 0 })); r2.visible = k > .3; fogo(k < .8); }]
  ] };
};

C.cromatografia = K => {
  mesa(K); const bq = K.vaso("bequer", 0, 0, 0, { s: 1.5 }), bas = K.peca("bastao", 0, .145, 0, { rz: 0 });
  const H = .12, W = .03, papel = K.add(new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ color: 0xfbfbf7, roughness: 1, side: THREE.DoubleSide }))); papel.position.set(0, .14 - H / 2, 0);
  const molhado = K.add(new THREE.Mesh(new THREE.PlaneGeometry(W, 1), new THREE.MeshStandardMaterial({ color: 0xd9e7ee, roughness: 1, transparent: true, opacity: .7, side: THREE.DoubleSide }))); molhado.position.z = .0006;
  const linha = K.add(new THREE.Mesh(new THREE.PlaneGeometry(W, .0008), new THREE.MeshBasicMaterial({ color: 0x555555 }))); linha.position.set(0, .03, .0008);
  const yO = .03, FRT = [["caroteno (laranja)", 0xf28c28, .92], ["xantofilas (amarelo)", 0xf2d33a, .7], ["clorofila a (verde-azulado)", 0x1f8f6a, .45], ["clorofila b (verde-amarelado)", 0x6aa83a, .32]];
  const manchas = FRT.map(([n, c, rf], i) => { const m = K.add(new THREE.Mesh(new THREE.CircleGeometry(.006, 20), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9 }))); m.position.set(0, yO, .001 + i * .0002); m.scale.set(1.3, .7, 1); const r = K.rotulo(`${n} · Rf ≈ ${String(rf).replace(".", ",")}`, .07, 0, 0, { h: .036 }); return { m, r, rf }; });
  const frente = K.rotulo("frente do solvente", -.07, 0, 0, { h: .036 });
  return { titulo: "Cromatografia em papel: pigmentos das folhas", passos: [
    ["Aplicar uma gota do extrato na linha de origem", "A linha fica acima do nível do solvente: se a mancha mergulhasse, os pigmentos se dissolveriam no líquido em vez de subir pelo papel.", 2.5, k => { bq.camadas([[0, .018, "#e9f4ee", .5]]); molhado.scale.y = .001; molhado.position.y = .02; manchas.forEach(s => { s.m.position.y = yO; s.m.material.color.set(0x2f6f2a); s.r.visible = false; }); frente.visible = false; }],
    ["O solvente sobe pelo papel (capilaridade)", "O papel é a fase estacionária; o solvente é a fase móvel. Ele sobe pelos poros do papel e arrasta os pigmentos.", 6, k => { const yF = lerp(.02, .125, ease(k)); molhado.scale.y = yF - .02; molhado.position.y = .02 + (yF - .02) / 2; frente.visible = k > .1; frente.position.y = yF;
      manchas.forEach((s, i) => { s.m.position.y = yO + (yF - yO) * s.rf * ease(seg(k, .05, 1)); s.m.material.color.set(k > .25 ? FRT[i][1] : 0x2f6f2a); }); }],
    ["Comparar as distâncias: o fator de retenção", "Rf = distância percorrida pela substância ÷ distância percorrida pelo solvente. Quem tem mais afinidade pela fase móvel sobe mais. O Rf depende do solvente e do papel.", 3, k => { manchas.forEach(s => { s.r.visible = k > .2; s.r.position.y = s.m.position.y; }); }]
  ] };
};

C.eta = K => {
  mesa(K, 1.3, .5); const vid = (x, w, cor, op) => { const t = K.add(new THREE.Mesh(new THREE.BoxGeometry(w, .14, .14), K.M.vidroGrosso())); t.position.set(x, .07, 0); const a = K.add(new THREE.Mesh(new THREE.BoxGeometry(w * .96, .12, .135), matLiquido(cor, op))); a.position.set(x, .062, 0); return a; };
  const est = [vid(-.5, .16, "#8a6b4a", .8), vid(-.3, .16, "#8a6b4a", .75), vid(-.08, .2, "#9e8c72", .65), vid(.16, .16, "#b9d0d9", .5), vid(.38, .16, "#cfe8f5", .4)];
  const pa = new THREE.Group(); pa.add(K.base.cil(.003, .003, .18, K.M.metal(), 0)); pa.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(.08, .03, .004), K.M.metal()), { position: new V3(0, .02, 0) })); pa.position.set(-.3, .01, 0); K.add(pa);
  const flocos = K.lote("argila", 160, () => ({ pos: new V3(-.08 + (rnd() - .5) * .18, .03 + rnd() * .09, (rnd() - .5) * .12), s: .004, y: .008 + rnd() * .006 }));
  const camadas = [[0xd8b36a, .01], [0x9a8f86, .03]].map(([c, y]) => { const m = K.add(new THREE.Mesh(new THREE.BoxGeometry(.15, .02, .13), new THREE.MeshStandardMaterial({ color: c, roughness: 1 }))); m.position.set(.16, y, 0); return m; });
  const nomes = ["1. coagulação (sulfato de alumínio)", "2. floculação (agitação lenta)", "3. decantação", "4. filtração (areia e cascalho)", "5. desinfecção (cloro) e flúor"].map((n, i) => K.rotulo(n, [-.5, -.3, -.08, .16, .38][i], .19 + (i % 2) * .04, 0, { h: .036 }));
  const fl = K.fluxo([[-.62, .12, 0], [-.5, .12, 0], [-.3, .12, 0], [-.08, .12, 0], [.16, .12, 0], [.38, .12, 0], [.5, .1, 0]], { n: 60, cor: 0x7fc3ff, r: .004, vel: .15, op: .5 });
  K.anims.push(t => { if (K.S.gira) pa.rotation.y = t * 2; });
  return { titulo: "Estação de tratamento de água", passos: [
    ["Coagulação: adicionar o coagulante", "O sulfato de alumínio (ou cloreto férrico) neutraliza as cargas das partículas finas de argila, que deixam de se repelir. É um tratamento químico.", 3, k => { fl.ligar(true); K.S.gira = false; nomes.forEach((r, i) => r.visible = i === 0); est.forEach((e, i) => e.material.color.set(["#8a6b4a", "#8a6b4a", "#9e8c72", "#b9d0d9", "#cfe8f5"][i])); flocos.mover((i, p) => ({ pos: p.pos, s: 0 })); }],
    ["Floculação: agitação lenta", "As partículas se juntam em flocos maiores e mais pesados.", 3, k => { K.S.gira = true; nomes.forEach((r, i) => r.visible = i <= 1); flocos.mover((i, p) => ({ pos: p.pos, s: p.s * ease(k) })); }],
    ["Decantação: os flocos vão para o fundo", "Operação física: os flocos, densos, sedimentam no decantador e formam o lodo.", 4, k => { K.S.gira = false; nomes.forEach((r, i) => r.visible = i <= 2); flocos.mover((i, p) => ({ pos: new V3(p.pos.x, lerp(p.pos.y, p.y, ease(k)), p.pos.z) })); est[2].material.color.set(new THREE.Color("#9e8c72").lerp(new THREE.Color("#b9d0d9"), ease(k))); }],
    ["Filtração em camadas de areia e cascalho", "Retém os flocos menores que não decantaram. A água sai límpida, mas ainda pode ter microrganismos.", 3, k => { nomes.forEach((r, i) => r.visible = i <= 3); }],
    ["Desinfecção e fluoretação", "O cloro mata os microrganismos (tratamento químico). A água límpida não é necessariamente potável: só depois da desinfecção e do controle de qualidade.", 3, k => { nomes.forEach(r => r.visible = true); }]
  ] };
};

/* quais cenas cada processo usa */
/* ---------- bloco 1 das fichas curtas ---------- */
C.sedimentacaoSimples = K => {
  mesa(K, .36, .26); const bq = K.vaso("bequer", 0, 0, 0, { s: 1.9 }), bas = K.peca("bastao", 0, .13, 0, { rz: .25 });
  const areia = K.lote("areia", 320, () => { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .052; return { pos: new V3(Math.cos(a) * r, .015 + rnd() * .13, Math.sin(a) * r), s: .0032, y: .006 + rnd() * .016 }; });
  const argila = K.lote("argila", 520, () => { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .053; return { pos: new V3(Math.cos(a) * r, .015 + rnd() * .13, Math.sin(a) * r), s: .0018, y: .024 + rnd() * .009 }; });
  const gira = (l, k, v) => l.mover((i, p) => { const r = Math.hypot(p.pos.x, p.pos.z), a = Math.atan2(p.pos.z, p.pos.x) + k * v * (1 + i % 5 * .12); return { pos: new V3(Math.cos(a) * r, p.pos.y, Math.sin(a) * r) }; });
  const cai = (l, k) => l.mover((i, p) => ({ pos: new V3(p.pos.x, lerp(p.pos.y, p.y, ease(Math.min(1, k * (1 + i % 4 * .12)))), p.pos.z) }));
  const cor = k => "#" + new THREE.Color("#8f6d48").lerp(new THREE.Color("#c9dfe9"), Math.round(k * 10) / 10).getHexString();
  const rA = K.rotulo("areia: grãos maiores, no fundo", .12, .015, 0), rG = K.rotulo("argila: grãos finos, por cima", -.12, .04, 0), rS = K.rotulo("sobrenadante: água mais clara", .12, .15, 0);
  return { titulo: "Sedimentação: água barrenta em repouso", passos: [
    ["Agitar: a água fica barrenta", "Com a agitação, areia e argila ficam espalhadas pela água. A mistura fica turva: é heterogênea, mas os grãos finos quase não se distinguem.", 3, k => { bas.visible = true; bas.position.set(Math.cos(k * 18) * .024, .13, Math.sin(k * 18) * .024); gira(areia, k, 10); gira(argila, k, 10); bq.camadas([[0, .08, cor(0), .72]]); [rA, rG, rS].forEach(r => r.visible = false); }],
    ["Repouso: a areia assenta primeiro", "Sem agitação, a gravidade puxa os grãos para o fundo. Os maiores e mais densos (areia) caem em segundos.", 3.5, k => { bas.visible = false; cai(areia, k); argila.mover((i, p) => ({ pos: p.pos })); bq.camadas([[0, .08, cor(.25 * k), .72 - .1 * k]]); rA.visible = k > .6; }],
    ["Mais tempo: a argila assenta e a água clareia", "A argila tem grãos muito finos: leva horas para assentar. É a sedimentação que acontece na moringa, na caixa d'água e no fundo dos rios.", 5, k => { cai(argila, k); bq.camadas([[0, .08, cor(.25 + .75 * ease(k)), .62 - .25 * ease(k)]]); rG.visible = k > .6; }],
    ["Resultado: sedimento e sobrenadante", "O sólido no fundo é o sedimento; a água de cima é o sobrenadante. Ela parece limpa, mas pode ter micróbios e sais dissolvidos: não é potável só por sedimentar.", 3, k => { bas.visible = false; cai(areia, 1); cai(argila, 1); bq.camadas([[0, .08, cor(1), .37]]); rA.visible = rG.visible = true; rS.visible = k > .3; }]
  ] };
};

C.prensagem = K => {
  mesa(K, .8, .45); const madeira = new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: .75 }), metal = new THREE.MeshStandardMaterial({ color: 0xb9c0c6, roughness: .3, metalness: .85 });
  const X = -.08, Y = .13, box = (w, h, d, m, x, y, z) => { const o = K.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); o.position.set(x, y, z); o.castShadow = true; return o; };
  box(.24, Y, .2, new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: .8 }), X, Y / 2, 0);
  box(.2, .014, .17, madeira, X, Y + .007, 0); const bico = box(.1, .006, .03, madeira, X + .14, Y + .006, 0); bico.rotation.z = -.12;
  box(.016, .3, .03, madeira, X - .095, Y + .15, 0); box(.016, .3, .03, madeira, X + .095, Y + .15, 0); box(.21, .022, .035, madeira, X, Y + .3, 0);
  for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, b = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.0028, .0028, .13, 8), metal)); b.position.set(X + Math.cos(a) * .058, Y + .08, Math.sin(a) * .058); }
  [Y + .02, Y + .145].forEach(y => { const t = K.add(new THREE.Mesh(new THREE.TorusGeometry(.058, .003, 8, 40), metal)); t.rotation.x = PI / 2; t.position.set(X, y, 0); });
  const fuso = new THREE.Group(); K.add(fuso); fuso.position.set(X, 0, 0);
  const rosca = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .26, 20), metal); rosca.position.y = .13; fuso.add(rosca);
  for (let i = 0; i < 18; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.0085, .0016, 6, 20), metal); t.rotation.x = PI / 2; t.position.y = .02 + i * .013; fuso.add(t); }
  const prato = new THREE.Mesh(new THREE.CylinderGeometry(.052, .052, .012, 40), metal); prato.position.y = 0; fuso.add(prato);
  const alav = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .2, 12), new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .5 })); alav.rotation.z = PI / 2; alav.position.y = .26; fuso.add(alav);
  const casca = new THREE.MeshStandardMaterial({ color: 0x9fb04a, roughness: .6 }), massa = new THREE.Group(); K.add(massa); massa.position.set(X, Y + .014, 0);
  for (let i = 0; i < 16; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.01, .011, .09, 14), i % 3 ? casca : new THREE.MeshStandardMaterial({ color: 0xc3c46a, roughness: .7 })); c.rotation.set(PI / 2, 0, (i * 1.7) % PI); c.position.set((rnd() - .5) * .05, .012 + Math.floor(i / 4) * .024, (rnd() - .5) * .05); massa.add(c); }
  const poca = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .003, 40), new THREE.MeshPhysicalMaterial({ color: 0xc9c36a, roughness: .1, transparent: true, opacity: 0, clearcoat: 1 }))); poca.position.set(X, Y + .016, 0);
  const bq = K.vaso("bequer", X + .22, 0, 0, { s: 1.2 }), jato = K.fluxo([[X + .185, Y + .002, 0], [X + .205, Y - .02, 0], [X + .218, .06, 0]], { cor: 0xc9c36a, r: .0032, vel: .8, op: .9, jato: true });
  const pos = (alt, giro) => { fuso.position.y = Y + .014 + alt; fuso.rotation.y = giro; massa.scale.y = Math.max(.3, (alt - .002) / .1); };
  const rC = K.rotulo("caldo: água com açúcares e sais (líquido)", X + .25, .15, 0), rB = K.rotulo("bagaço: fibras sólidas que ficam", X - .12, Y + .07, 0), rP = K.rotulo("o parafuso empurra o prato para baixo", X, Y + .33, 0);
  return { titulo: "Prensagem: caldo de cana", passos: [
    ["Colocar os pedaços de cana na prensa", "A cana é uma mistura heterogênea: fibras sólidas (bagaço) encharcadas de caldo. A prensa tem um cesto com frestas e um prato movido por parafuso.", 2.5, k => { pos(.1, 0); jato.ligar(false); poca.material.opacity = 0; bq.camadas([]); [rC, rB, rP].forEach(r => r.visible = false); }],
    ["Girar o parafuso: a pressão espreme a cana", "Cada volta do parafuso desce o prato e aperta as fibras. O caldo, que é líquido, escapa pelas frestas; as fibras ficam presas no cesto.", 5, k => { const u = ease(k); pos(.1 - .045 * u, u * 9); rP.visible = true; poca.material.opacity = .75 * u; jato.ligar(k > .25); bq.camadas([[0, .04 * ease(seg(k, .25, 1)), "#c9c36a", .82]]); }],
    ["Apertar mais até quase não sair caldo", "Quanto maior a pressão, mais caldo sai. Mesmo assim um pouco fica no bagaço: a separação não é total (na usina, a cana passa por vários rolos).", 4, k => { const u = ease(k); pos(.055 - .022 * u, 9 + u * 5); rP.visible = false; jato.ligar(k < .85); bq.camadas([[0, .04 + .025 * u, "#c9c36a", .82]]); }],
    ["Resultado: caldo no béquer e bagaço na prensa", "O caldo ainda é mistura (água, sacarose e sais): pode ser filtrado e depois evaporado para virar rapadura ou açúcar. O bagaço vira combustível nas usinas.", 3, k => { pos(.033 + .04 * ease(k), 14 - ease(k) * 4); jato.ligar(false); bq.camadas([[0, .065, "#c9c36a", .82]]); poca.material.opacity = .75 * (1 - ease(k)); rC.visible = rB.visible = k > .3; }]
  ] };
};

C.cristalizacaoCu = K => {
  mesa(K, .34, .26); const ch = chapaQ(K, 0, 0), Y = .034, bq = K.vaso("bequer", 0, Y, 0, { s: 1.3 });
  const solido = K.lote("cuso4", 70, () => { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .03; return { pos: new V3(Math.cos(a) * r, Y + .006 + rnd() * .006, Math.sin(a) * r), s: .006, rot: new THREE.Euler(rnd() * 3, rnd() * 3, 0) }; });
  const fundo = K.lote("cuso4", 40, () => { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .03; return { pos: new V3(Math.cos(a) * r, Y + .005, Math.sin(a) * r), s: .005, v: rnd(), rot: new THREE.Euler(rnd() * 3, rnd() * 3, 0) }; });
  const fio = new THREE.Group(); K.add(fio);
  const lapis = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, .13, 6), new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: .5 })); lapis.rotation.z = PI / 2; lapis.position.y = Y + .122; fio.add(lapis);
  const linha = new THREE.Mesh(new THREE.CylinderGeometry(.0006, .0006, 1, 6), new THREE.MeshStandardMaterial({ color: 0xf4f1e8 })); fio.add(linha);
  const geo = new THREE.BoxGeometry(1, .8, .6); geo.applyMatrix4(new THREE.Matrix4().set(1, .28, 0, 0, 0, 1, .18, 0, .12, 0, 1, 0, 0, 0, 0, 1));
  const cristal = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0x1f6fe0, roughness: .08, clearcoat: 1, transparent: true, opacity: .92, emissive: 0x0a2a66, emissiveIntensity: .25 })); fio.add(cristal);
  const pendura = (comp, tam) => { const topo = Y + .118; linha.scale.y = comp; linha.position.y = topo - comp / 2; cristal.position.y = topo - comp - tam * .35; cristal.scale.setScalar(tam); };
  const cor = v => "#" + new THREE.Color("#e8f3fb").lerp(new THREE.Color("#1659c4"), v).getHexString();
  const temps = ["80 °C", "60 °C", "40 °C", "25 °C"].map(t => K.rotulo("solução: " + t, .1, .17, 0)), mostraT = n => temps.forEach((r, i) => r.visible = i === n);
  const rC = K.rotulo("cristal de CuSO₄·5H₂O", .06, .24, 0), rM = K.rotulo("solução-mãe: ainda azul", -.05, .08, .05);
  return { titulo: "Cristalização: um cristal de sulfato de cobre", passos: [
    ["Dissolver o sulfato de cobre em água quente", "A 80 °C a água dissolve mais que o dobro do sulfato de cobre que dissolve a 25 °C. Mexendo, o sólido azul some e a solução fica azul: é uma mistura homogênea.", 4, k => { ch.calor(.8 * ease(seg(k, 0, .3))); const u = ease(seg(k, .2, 1)); solido.mover((i, p) => ({ pos: p.pos, s: p.s * (1 - u), rot: p.rot })); fundo.mover((i, p) => ({ pos: p.pos, s: 0, rot: p.rot })); bq.camadas([[0, .07, cor(.15 + .85 * u), .8]]); fio.visible = false; fio.position.y = 0; mostraT(k < .3 ? 3 : 0); rC.visible = rM.visible = false; }],
    ["Desligar e pendurar um cristal-semente", "Um cristalzinho preso numa linha amarrada a um lápis serve de semente: os íons de cobre e de sulfato vão se encaixar nele, camada por camada.", 3, k => { ch.calor(.8 * (1 - ease(k))); fio.visible = true; fio.position.y = 0; pendura(.03 + .03 * ease(k), .008); mostraT(1); }],
    ["Esfriar devagar (horas a dias)", "Esfriando, cabe menos sulfato de cobre dissolvido: o excesso sai da solução e o cristal cresce. Quanto mais lento, maior e mais perfeito o cristal. Alguns cristais também se formam no fundo.", 6, k => { ch.calor(0); const u = ease(k); pendura(.06, .008 + .03 * u); fundo.mover((i, p) => ({ pos: p.pos, s: p.v < u ? p.s * (.4 + .6 * u) : 0, rot: p.rot })); bq.camadas([[0, .07, cor(1 - .15 * u), .8]]); mostraT(Math.min(3, 1 + Math.floor(u * 3))); }],
    ["Resultado: retirar o cristal", "Levantando o lápis, sai um cristal azul de CuSO₄·5H₂O. A solução que sobra (solução-mãe) continua azul: ainda tem sulfato de cobre dissolvido. Faça só com professor, luvas e óculos; em casa, use açúcar ou pedra-ume.", 3.5, k => { ch.calor(0); fio.visible = true; pendura(.06, .038); fundo.mover((i, p) => ({ pos: p.pos, s: p.s, rot: p.rot })); solido.mover((i, p) => ({ pos: p.pos, s: 0, rot: p.rot })); bq.camadas([[0, .07, cor(.85), .8]]); fio.position.y = .065 * ease(k); rC.visible = k > .4; rM.visible = k > .4; mostraT(-1); }]
  ] };
};

C.recristalizacao = K => {
  mesa(K, .62, .3); const ch = chapaQ(K, -.2, 0), Y = .034, e1 = K.vaso("erlenmeyer", -.2, Y, 0), e2 = K.vaso("erlenmeyer", .12, 0, 0), fun = K.peca("funil-vidro", .12, .13, 0);
  const papel = K.add(new THREE.Mesh(new THREE.ConeGeometry(.038, .045, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xfbfbf7, roughness: 1, side: THREE.DoubleSide }))); papel.rotation.x = PI; papel.position.set(.12, .231, 0);
  const P0 = new V3(-.2, Y, 0), PF = new V3(-.045, .215, 0), ROT = -1.25; e1.position.copy(PF); e1.rotation.z = ROT; K.g.updateMatrixWorld(true);
  const bico = e1.localToWorld(new V3(0, .128, 0)).sub(K.g.position); e1.position.copy(P0); e1.rotation.z = 0;
  const jato = K.fluxo([[bico.x, bico.y, 0], [(bico.x + .12) / 2, bico.y + .004, 0], [.115, .232, 0]], { cor: 0xf1e7a6, r: .0026, vel: .9, op: .9, jato: true }), pinga = K.fluxo([[.12, .13, 0], [.12, .03, 0]], { n: 6, r: .0022, vel: .9, gota: true });
  const imp = K.lote("sacarose", 140, () => { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .028; return { pos: new V3(Math.cos(a) * r, .005 + rnd() * .008, Math.sin(a) * r), s: .003 }; });
  const carvao = K.lote("carvao", 45, () => { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .026; return { pos: new V3(Math.cos(a) * r, .005 + rnd() * .006, Math.sin(a) * r), s: .0032, cone: new V3(.12 + Math.cos(a) * r * .45, .214 + r * .5, Math.sin(a) * r * .45) }; });
  const cristais = K.lote("kno3", 150, () => { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .03; return { pos: new V3(.12 + Math.cos(a) * r, .004 + rnd() * .008, Math.sin(a) * r), s: .0085, v: rnd(), rot: new THREE.Euler(rnd() * 2, rnd() * 6, rnd()) }; });
  const em1 = (l, f) => l.mover((i, p) => ({ pos: e1.localToWorld(p.pos.clone()).sub(K.g.position), s: f ? f(i, p) : p.s }));
  const rI = K.rotulo("sólido impuro: ácido benzoico + carvão + corante amarelo", -.2, .2, 0), rQ = K.rotulo("quente: ácido dissolvido, carvão não", -.2, .2, 0);
  const rC = K.rotulo("cristais de ácido benzoico, mais puros", .26, .02, 0), rP = K.rotulo("no papel: carvão (insolúvel)", .26, .26, 0), rM = K.rotulo("água-mãe: o corante fica dissolvido", .26, .13, 0);
  const fora = () => [rI, rQ, rC, rP, rM].forEach(r => r.visible = false);
  return { titulo: "Recristalização: purificar o ácido benzoico", passos: [
    ["Juntar o sólido impuro e água", "O ácido benzoico impuro tem carvão (não dissolve em água) e um corante amarelo (dissolve). A ideia é usar a solubilidade, que muda muito com a temperatura.", 3, k => { fora(); ch.calor(0); e1.position.copy(P0); e1.rotation.z = 0; e1.camadas([[0, .05, "#eef3f6", .4]]); e2.camadas([]); jato.ligar(false); pinga.ligar(false); em1(imp); em1(carvao); cristais.mover((i, p) => ({ pos: p.pos, s: 0, rot: p.rot })); rI.visible = k > .3; }],
    ["Aquecer até o ácido dissolver", "Perto de 100 °C, 100 mL de água dissolvem cerca de 5,6 g de ácido benzoico; a 25 °C, só 0,34 g. Quente, ele dissolve; o carvão continua sólido.", 4, k => { fora(); rQ.visible = k > .5; ch.calor(.8 * ease(seg(k, 0, .3))); const u = ease(seg(k, .2, 1)); em1(imp, (i, p) => p.s * (1 - u)); em1(carvao); e1.camadas([[0, .05, "#" + new THREE.Color("#eef3f6").lerp(new THREE.Color("#f0e28a"), u).getHexString(), .45]]); }],
    ["Filtrar a quente", "Ainda quente, a solução passa pelo papel de filtro: o carvão fica retido. Se esfriar no caminho, o ácido cristaliza no funil, por isso a filtração é rápida e com tudo aquecido.", 5, k => { fora(); ch.calor(.5); const u = ease(seg(k, 0, .2)); e1.position.lerpVectors(P0, PF, u); e1.rotation.z = ROT * u; const v = ease(seg(k, .15, .85));
      jato.ligar(k > .15 && k < .85); pinga.ligar(k > .25); e1.camadas([[0, .05 * (1 - v), "#f0e28a", .45]]); e2.camadas([[0, .045 * ease(seg(k, .25, 1)), "#f1e7a6", .45]]); imp.mover((i, p) => ({ pos: p.pos, s: 0 }));
      carvao.mover((i, p) => { const w = ease(seg(k, .2 + i / 45 * .4, .45 + i / 45 * .4)); return { pos: e1.localToWorld(p.pos.clone()).sub(K.g.position).lerp(p.cone, w), s: p.s }; }); }],
    ["Esfriar devagar: os cristais se formam", "Esfriando, cabe cada vez menos ácido benzoico na água e ele cristaliza. O corante, em pouca quantidade, continua dissolvido. Resfriar devagar (depois no gelo) dá cristais maiores e mais puros.", 6, k => { fora(); ch.calor(0); jato.ligar(false); pinga.ligar(k < .3); const u = ease(seg(k, 0, .25)); e1.position.lerpVectors(PF, P0, u); e1.rotation.z = ROT * (1 - u); e1.camadas([]);
      carvao.mover((i, p) => ({ pos: p.cone, s: p.s })); const w = ease(seg(k, .2, 1)); cristais.mover((i, p) => ({ pos: p.pos, s: p.v < w ? p.s : 0, rot: p.rot })); e2.camadas([[0, .045, "#f1e7a6", .4]]); }],
    ["Resultado: cristais puros, impurezas separadas", "Os cristais brancos são filtrados e secos. Para conferir a pureza, mede-se o ponto de fusão: o ácido benzoico puro funde a 122 °C. Impuro, funde antes e numa faixa de temperatura.", 3.5, k => { fora(); ch.calor(0); jato.ligar(false); pinga.ligar(false); e1.position.copy(P0); e1.rotation.z = 0; e1.camadas([]); imp.mover((i, p) => ({ pos: p.pos, s: 0 })); e2.camadas([[0, .045, "#f1e7a6", .4]]); rC.visible = rP.visible = rM.visible = k > .3; cristais.mover((i, p) => ({ pos: p.pos, s: p.s, rot: p.rot })); carvao.mover((i, p) => ({ pos: p.cone, s: p.s })); }]
  ] };
};

/* ---------- bloco 2 das fichas curtas ---------- */
C.extracaoLL = K => {
  mesa(K); K.peca("suporte", 0, 0, -.02); K.peca("argola", 0, .18, .055, { ry: -PI / 2 });
  const fb = K.peca("funil-bromo", 0, .155, .145); const tira = []; fb.traverse(o => { if (o.isMesh && o.material && o.material.transparent && o.material.color && [0x3c8de0, 0xf2c94c].includes(o.material.color.getHex()) && !o.material.userData.vidro) tira.push(o); }); tira.forEach(o => o.parent.remove(o));
  const perfil = [...K.base.curva([[0.004, 0.072], [0.018, 0.088], [0.034, 0.122], [0.038, 0.15], [0.03, 0.18], [0.0135, 0.198], [0.01, 0.206]]), [0.01, 0.22]], corpo = fb.children[0], liq = new THREE.Group(); corpo.add(liq);
  let chave = ""; const camadas = (hA, hO, cA, cO, oO = .35) => { const k = [hA, hO].map(v => Math.round(v * 3000)).join(":") + cA + cO + oO; if (k === chave) return; chave = k; liq.children.slice().forEach(o => { liq.remove(o); o.geometry.dispose(); }); if (hA > .0735) liq.add(K.base.liquido(perfil, hA, cA, .073)); if (hO > hA + .001) { const m = K.base.liquido(perfil, hO, cO, Math.max(.073, hA)); m.material = K.base.M.liquido(cO, oO); liq.add(m); } };
  const tampa = new THREE.Mesh(new THREE.CylinderGeometry(.009, .008, .014, 20), new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: .4 })); tampa.position.y = .226; corpo.add(tampa);
  const torn = []; fb.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0x2f6fd6 && o.geometry.type !== "LatheGeometry" && o !== tampa) torn.push(o); });
  const erl = K.vaso("erlenmeyer", 0, 0, .145), pinga = K.fluxo([[0, .155, .145], [0, .06, .145]], { n: 14, r: .002, vel: 1.2, gota: true });
  const AG = ["#b5651d", "#f1e6a8"], HX = ["#f4f8fb", "#9b3fc0"], mix = (c, u) => "#" + new THREE.Color(c[0]).lerp(new THREE.Color(c[1]), Math.round(u * 10) / 10).getHexString();
  const rH = K.rotulo("hexano (0,66 g/cm³): fica em cima", .1, .34, .145), rA = K.rotulo("água (1,00 g/cm³): embaixo", .1, .27, .145), rI = K.rotulo("o iodo passou para o hexano (violeta)", .1, .37, .145), rE = K.rotulo("fase aquosa: quase sem iodo", .1, .06, .145);
  const so = () => [rH, rA, rI, rE].forEach(r => r.visible = false), abrir = v => torn.forEach(o => o.rotation.y = v ? PI / 2 : 0), pose = (rz = 0, y = .155) => { fb.rotation.z = rz; fb.position.y = y; };
  return { titulo: "Extração líquido-líquido: iodo da água para o hexano", passos: [
    ["Colocar a solução de iodo em água no funil", "O iodo dissolve pouco na água e deixa a solução amarelo-acastanhada. Torneira fechada.", 2.5, k => { so(); pose(); abrir(false); tampa.visible = false; pinga.ligar(false); erl.camadas([]); camadas(lerp(.073, .115, ease(k)), 0, AG[0], HX[0]); }],
    ["Adicionar o hexano", "Hexano e água são imiscíveis: formam duas fases. O hexano, menos denso, fica por cima. Agora o iodo está só na água.", 2.5, k => { so(); camadas(.115, lerp(.115, .15, ease(k)), AG[0], HX[0], .25); rH.visible = rA.visible = k > .4; }],
    ["Tampar e agitar, aliviando a pressão", "Com o funil tampado e invertido, agita-se e abre-se a torneira de vez em quando para soltar o vapor do solvente. A agitação aumenta o contato entre as fases e o iodo passa para o hexano.", 5, k => { so(); tampa.visible = true; const a = Math.sin(k * 26) * .5 * Math.sin(k * PI); pose(a, .155 + .04 * Math.sin(k * PI)); const u = ease(k); camadas(.115, .15, mix(AG, u), mix(HX, u), .25 + .45 * u); }],
    ["Repouso: as fases se separam de novo", "O iodo é dezenas de vezes mais solúvel no hexano (apolar, como ele) do que na água. A razão entre as concentrações nas duas fases é o coeficiente de partição.", 3, k => { so(); pose(); camadas(.115, .15, AG[1], HX[1], .7); rI.visible = k > .3; }],
    ["Tirar a tampa e escoar a fase aquosa", "Sem a tampa entra ar e o líquido escoa. A fase de baixo, a água, sai pela torneira; fecha-se quando a interface chega perto dela.", 5, k => { so(); tampa.visible = false; abrir(k < .97); pinga.ligar(k < .97); const hA = lerp(.115, .0738, ease(k)); camadas(hA, hA + .035, AG[1], HX[1], .7); erl.camadas([[0, .045 * ease(k), AG[1], .5]]); }],
    ["Resultado: o iodo está no hexano", "No funil ficou o hexano violeta com o iodo; no erlenmeyer, a água quase sem cor. Para tirar mais iodo, repete-se a extração com solvente novo: várias extrações pequenas rendem mais que uma grande.", 3, k => { so(); pose(); tampa.visible = false; abrir(false); pinga.ligar(false); camadas(.0738, .1088, AG[1], HX[1], .7); erl.camadas([[0, .045, AG[1], .5]]); rI.visible = rE.visible = k > .3; }]
  ] };
};

C.extracaoSL = K => {
  mesa(K, .4, .28); const ch = chapaQ(K, 0, 0), Y = .034, bq = K.vaso("bequer", 0, Y, 0, { s: 1.4 });
  const bolhas = K.fluxo([[0, Y + .01, 0], [.006, Y + .05, .004], [-.004, Y + .09, 0]], { n: 16, cor: 0xffffff, r: .002, vel: .7, op: .5 });
  const sache = new THREE.Group(); K.add(sache);
  const saco = new THREE.Mesh(new THREE.BoxGeometry(.034, .044, .007), new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: .95 })); saco.renderOrder = 2; sache.add(saco);
  const folhas = new THREE.InstancedMesh(new THREE.BoxGeometry(.0035, .0009, .0025), new THREE.MeshStandardMaterial({ color: 0xa89034, roughness: .9 }), 40), d = new THREE.Object3D();
  for (let i = 0; i < 40; i++) { d.position.set((rnd() - .5) * .024, (rnd() - .5) * .032, (rnd() - .5) * .003); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.updateMatrix(); folhas.setMatrixAt(i, d.matrix); } sache.add(folhas);
  const fio = new THREE.Mesh(new THREE.CylinderGeometry(.0005, .0005, 1, 5), new THREE.MeshStandardMaterial({ color: 0xf4f1e8 })); K.add(fio);
  const etiq = K.add(new THREE.Mesh(new THREE.BoxGeometry(.014, .018, .001), new THREE.MeshStandardMaterial({ color: 0xe8c43a, roughness: .6 }))); etiq.position.set(.052, .135, 0);
  const pluma = K.add(new THREE.Mesh(new THREE.SphereGeometry(.022, 24, 16), new THREE.MeshBasicMaterial({ color: 0xc9902e, transparent: true, opacity: 0, depthWrite: false })));
  const pinga = K.fluxo([[0, .16, 0], [0, .135, 0]], { n: 5, cor: 0xd9a63a, r: .002, vel: 1, gota: true });
  const poe = y => { sache.position.set(0, y, 0); const a = new V3(0, y + .02, 0), b = new V3(.05, .145, 0); fio.position.copy(a).add(b).multiplyScalar(.5); fio.scale.y = a.distanceTo(b); fio.lookAt(b); fio.rotateX(PI / 2); pluma.position.set(0, y - .012, 0); };
  const cor = u => "#" + new THREE.Color("#e8f3f8").lerp(new THREE.Color("#c98a2a"), Math.round(u * 12) / 12).getHexString();
  const rS = K.rotulo("sachê: folhas secas de camomila", .12, .2, 0), rX = K.rotulo("extrato (chá): água + substâncias das folhas", .13, .1, 0), rF = K.rotulo("folhas esgotadas: o sólido que sobra", .12, .2, 0);
  const so = () => [rS, rX, rF].forEach(r => r.visible = false);
  return { titulo: "Extração sólido-líquido: fazer um chá", passos: [
    ["Aquecer a água", "A água é o solvente (o extrator). Quente, ela dissolve mais depressa as substâncias das folhas.", 3, k => { so(); ch.calor(.8 * ease(seg(k, 0, .4))); bolhas.ligar(k > .5); bq.camadas([[0, .07, cor(0), .45]]); poe(.24); pluma.material.opacity = 0; pinga.ligar(false); }],
    ["Mergulhar o sachê", "As folhas são o sólido com os componentes que queremos (aromas, pigmentos e outras substâncias solúveis em água).", 2.5, k => { so(); ch.calor(0); bolhas.ligar(false); poe(lerp(.24, .085, ease(k))); rS.visible = true; }],
    ["Infusão: o solvente retira os solúveis", "A água entra nas folhas, dissolve as substâncias solúveis e elas se espalham (difusão). O que não dissolve, como a celulose das folhas, fica no sachê.", 6, k => { so(); poe(.085 + Math.sin(k * 14) * .006); const u = ease(k); pluma.material.opacity = .35 * Math.sin(Math.min(1, k * 1.4) * PI * .9); pluma.scale.set(1 + u * .8, 1 + u * 1.4, 1 + u * .8); bq.camadas([[0, .07, cor(u), .3 + .15 * u]]); }],
    ["Retirar o sachê", "Tirar o sólido é uma separação simples: o sachê funciona como um filtro. No café, o coador faz o mesmo papel.", 3, k => { so(); pluma.material.opacity = 0; poe(lerp(.085, .2, ease(k))); pinga.ligar(k > .3); bq.camadas([[0, .07, cor(1), .5]]); }],
    ["Resultado: extrato e sólido esgotado", "O chá é uma solução: uma mistura homogênea das substâncias extraídas na água. A mesma ideia, com outros solventes, extrai óleos de sementes, cafeína e corantes naturais.", 3, k => { pinga.ligar(false); poe(.2); pluma.material.opacity = 0; bq.camadas([[0, .07, cor(1), .6]]); rX.visible = rF.visible = k > .3; }]
  ] };
};

C.soxhlet = K => {
  mesa(K, .75, .42); K.peca("suporte", 0, 0, -.1); const vid = K.M.vidro(), Mx = (geo, mat, x, y, z) => { const o = K.add(new THREE.Mesh(geo, mat)); o.position.set(x, y, z); return o; };
  const manta = Mx(new THREE.CylinderGeometry(.062, .058, .07, 40), new THREE.MeshStandardMaterial({ color: 0xd9dde1, roughness: .5, metalness: .3 }), 0, .035, 0);
  const brilho = Mx(new THREE.SphereGeometry(.05, 32, 12, 0, PI * 2, PI / 2, PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a1f, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false }), 0, .088, 0);
  const R = .046, yb = .09; Mx(new THREE.SphereGeometry(R, 40, 24), vid, 0, yb, 0); Mx(new THREE.CylinderGeometry(.011, .011, .04, 20, 1, true), vid, 0, yb + R + .012, 0);
  const solv = Mx(new THREE.SphereGeometry(R * .95, 32, 16, 0, PI * 2, PI * .55, PI * .45), new THREE.MeshPhysicalMaterial({ color: 0xf4f8fb, transparent: true, opacity: .45, roughness: .05, depthWrite: false }), 0, yb, 0);
  const y0 = .158, H = .13; Mx(new THREE.CylinderGeometry(.03, .03, H, 40, 1, true), vid, 0, y0 + H / 2, 0); Mx(new THREE.CylinderGeometry(.012, .03, .012, 30, 1, true), vid, 0, y0 - .006, 0);
  const cart = Mx(new THREE.CylinderGeometry(.021, .021, .1, 32), new THREE.MeshStandardMaterial({ color: 0xf1e8d4, roughness: 1, transparent: true, opacity: .85 }), 0, y0 + .055, 0);
  const sem = new THREE.InstancedMesh(new THREE.SphereGeometry(.004, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd9b27a, roughness: .6 }), 22), d = new THREE.Object3D();
  for (let i = 0; i < 22; i++) { const a = rnd() * 6.3, r = rnd() * .016; d.position.set(Math.cos(a) * r, y0 + .1 + rnd() * .004, Math.sin(a) * r); d.scale.set(1.5, .9, 1); d.updateMatrix(); sem.setMatrixAt(i, d.matrix); } K.add(sem);
  const cam = Mx(new THREE.CylinderGeometry(.0285, .0285, 1, 32), new THREE.MeshPhysicalMaterial({ color: 0xf2e38a, transparent: true, opacity: .5, roughness: .05, depthWrite: false }), 0, 0, 0);
  const nivel = h => { cam.visible = h > .002; cam.scale.y = Math.max(h, .001); cam.position.y = y0 + h / 2; };
  const sifC = new THREE.CatmullRomCurve3([new V3(.028, y0 + .003, 0), new V3(.045, y0 + .004, 0), new V3(.046, y0 + .11, 0), new V3(.052, y0 + .118, 0), new V3(.058, y0 + .11, 0), new V3(.058, y0 - .02, 0), new V3(.03, yb + R + .006, 0), new V3(.008, yb + R + .02, 0)]);
  K.add(new THREE.Mesh(new THREE.TubeGeometry(sifC, 60, .0035, 8), vid));
  const vapC = new THREE.CatmullRomCurve3([new V3(-.009, yb + R + .025, 0), new V3(-.035, yb + R + .03, 0), new V3(-.048, y0 + .02, 0), new V3(-.048, y0 + H - .01, 0), new V3(-.03, y0 + H + .002, 0)]);
  K.add(new THREE.Mesh(new THREE.TubeGeometry(vapC, 50, .0055, 10), vid));
  const yc = y0 + H + .01; Mx(new THREE.CylinderGeometry(.022, .022, .15, 32, 1, true), vid, 0, yc + .075, 0); const camisa = Mx(new THREE.CylinderGeometry(.0205, .0205, .148, 32), new THREE.MeshPhysicalMaterial({ color: 0x5fb8f0, transparent: true, opacity: 0, roughness: .05, depthWrite: false }), 0, yc + .075, 0);
  Mx(new THREE.CylinderGeometry(.007, .007, .15, 16), vid, 0, yc + .075, 0);
  const mEnt = K.fluxo([[.13, .004, .08], [.06, .12, .05], [.024, yc + .015, .006]], { cor: 0x3d9be0, r: .004, vel: .5, op: .9, jato: true }), mSai = K.fluxo([[.024, yc + .135, .006], [.08, yc + .16, .05], [.16, .02, .12]], { cor: 0x3d9be0, r: .004, vel: .5, op: .9, jato: true });
  const agua = v => { mEnt.ligar(v); mSai.ligar(v); camisa.material.opacity = v ? .35 : 0; };
  const vap = K.fluxo(vapC.getPoints(6).map(v => [v.x, v.y, v.z]).concat([[0, yc + .02, 0]]), { n: 30, cor: 0xffffff, r: .0028, vel: .4, op: .35 }), bolhas = K.fluxo([[0, yb - .03, 0], [.005, yb, .004], [-.003, yb + .02, 0]], { n: 20, cor: 0xffffff, r: .002, vel: .9, op: .55 });
  const pinga = K.fluxo([[0, yc + .005, 0], [0, y0 + .1, 0]], { n: 6, r: .002, vel: 1, gota: true }), sifao = K.fluxo(sifC.getPoints(10).map(v => [v.x, v.y, v.z]), { cor: 0xf2e38a, r: .0028, vel: 1.4, op: .9, jato: true });
  const calor = v => { brilho.material.opacity = Math.min(.7, v * .6); };
  const corSolv = u => solv.material.color.set("#" + new THREE.Color("#f4f8fb").lerp(new THREE.Color("#e2b21c"), u).getHexString()), corCam = u => cam.material.color.set("#" + new THREE.Color("#f4f8fb").lerp(new THREE.Color("#f2d34a"), u).getHexString());
  const rCo = K.rotulo("condensador: o vapor vira líquido", .1, yc + .12, 0), rCa = K.rotulo("cartucho de papel com a amostra moída", -.12, y0 + .06, 0), rSi = K.rotulo("sifão: esvazia a câmara de uma vez", .13, y0 + .1, 0), rB = K.rotulo("balão: solvente fervendo", .12, yb, 0);
  const rX = K.rotulo("extrato acumulado no balão", .12, yb, 0), rE = K.rotulo("amostra esgotada no cartucho", -.12, y0 + .06, 0), so = () => [rCo, rCa, rSi, rB, rX, rE].forEach(r => r.visible = false);
  const ciclo = (k, n) => { const t = k * n, c = Math.min(n - 1, Math.floor(t)), f = t - c; const h = f < .75 ? .1 * f / .75 : .1 * (1 - (f - .75) / .25); nivel(h); sifao.ligar(f >= .75); corCam(.8 * Math.pow(.6, c)); corSolv(Math.min(1, (c + (f >= .75 ? (f - .75) / .25 : 0)) / n * 1.1)); };
  return { titulo: "Extração por Soxhlet: óleo de sementes de amendoim", passos: [
    ["Conferir a montagem", "Embaixo, o balão com o solvente; no meio, o extrator com o cartucho de papel cheio de amostra moída; em cima, o condensador. O tubo largo leva o vapor; o fino, o sifão, traz o líquido de volta.", 3, k => { so(); calor(0); agua(false); vap.ligar(false); bolhas.ligar(false); pinga.ligar(false); sifao.ligar(false); nivel(0); corSolv(0); rCa.visible = k > .2; rSi.visible = k > .5; }],
    ["Água no condensador e aquecer o balão", "O solvente ferve; o vapor sobe pelo tubo lateral, passa ao lado da amostra sem tocá-la e chega ao condensador.", 4, k => { so(); agua(true); calor(ease(k)); bolhas.ligar(k > .3); vap.ligar(k > .5); rB.visible = true; }],
    ["O solvente condensa e cai sobre a amostra", "O líquido quente pinga no cartucho e começa a dissolver o óleo das sementes. A câmara vai enchendo devagar.", 4, k => { so(); agua(true); calor(1); bolhas.ligar(true); vap.ligar(true); pinga.ligar(true); sifao.ligar(false); nivel(.075 * ease(k)); corCam(.8 * ease(k)); rCo.visible = true; }],
    ["Sifonação: os ciclos se repetem", "Quando o líquido chega ao alto do sifão, a câmara esvazia de uma vez e o extrato desce para o balão. O solvente evapora de novo, mas o óleo não: ele fica e se acumula no balão. Cada ciclo usa solvente limpo.", 9, k => { so(); agua(true); calor(1); bolhas.ligar(true); vap.ligar(true); pinga.ligar(true); ciclo(k, 3); rSi.visible = true; }],
    ["Resultado: o extrato no balão", "Depois de muitos ciclos (horas), o óleo está todo no balão, dissolvido no solvente, que se recupera por evaporação. A amostra fica esgotada. Solventes inflamáveis e aquecimento longo: só no virtual ou no laboratório com supervisão.", 3.5, k => { so(); calor(1 - ease(k)); bolhas.ligar(k < .4); vap.ligar(k < .5); pinga.ligar(false); sifao.ligar(false); nivel(0); corSolv(1); agua(k < .8); rX.visible = rE.visible = k > .3; }]
  ] };
};

C.ccd = K => {
  mesa(K, .4, .28); const cuba = K.vaso("bequer", -.04, 0, 0, { s: 1.6 }); cuba.camadas([[0, .01, "#eef6fa", .45]]);
  const tampa = K.peca("vidro-relogio", -.04, .147, 0, { s: 1.25 });
  const placa = new THREE.Group(); K.add(placa); const W = .05, H = .11;
  placa.add(new THREE.Mesh(new THREE.BoxGeometry(W, H, .0015), new THREE.MeshStandardMaterial({ color: 0xc9ced3, metalness: .7, roughness: .35 })));
  const silica = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ color: 0xf7f7f3, roughness: 1, emissive: 0x39ff6a, emissiveIntensity: 0 })); silica.position.z = .0009; placa.add(silica);
  const molhado = new THREE.Mesh(new THREE.PlaneGeometry(W, 1), new THREE.MeshStandardMaterial({ color: 0xdfe8ec, roughness: 1, transparent: true, opacity: .55 })); molhado.position.z = .001; placa.add(molhado);
  const yO = -.04, lin = new THREE.Mesh(new THREE.PlaneGeometry(W * .9, .0006), new THREE.MeshBasicMaterial({ color: 0x777777 })); lin.position.set(0, yO, .0012); placa.add(lin);
  const mancha = (cor, x) => { const m = new THREE.Mesh(new THREE.CircleGeometry(.0035, 20), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .92 })); m.position.set(x, yO, .0014); m.scale.set(1.2, .8, 1); placa.add(m); return m; };
  const AM = 0xf2c80f, AZ = 0x1f5fd6, RF = { am: .32, az: .7 };
  const M = [{ m: mancha(AM, -.015), rf: RF.am, c: AM }, { m: mancha(AZ, -.015), rf: RF.az, c: AZ }, { m: mancha(AM, 0), rf: RF.am, c: AM }, { m: mancha(AZ, .015), rf: RF.az, c: AZ }];
  const verde = mancha(0x2f9a3c, -.015); verde.position.z = .0016;
  const fora = { p: new V3(.12, .002, .02), r: new THREE.Euler(-PI / 2, 0, 0) }, dentro = { p: new V3(-.04, .007 + H / 2, -.006), r: new THREE.Euler(-.14, 0, 0) }, mostra = { p: new V3(.11, .1, .03), r: new THREE.Euler(-.25, -.3, 0), s: 1.7 };
  const ir = (a, b, u) => { placa.scale.setScalar(lerp(a.s || 1, b.s || 1, u)); placa.position.lerpVectors(a.p, b.p, u); placa.rotation.set(lerp(a.r.x, b.r.x, u), lerp(a.r.y, b.r.y, u), 0); };
  const frente = y => { molhado.visible = y > yO - .05; const b = -H / 2; molhado.scale.y = Math.max(.0001, y - b); molhado.position.y = b + (y - b) / 2; };
  const sobe = u => { const yF = lerp(-H / 2 + .009, H / 2 - .012, u); frente(yF); M.forEach(s => s.m.position.y = yO + (yF - yO) * s.rf * ease(seg(u, .08, 1))); verde.material.opacity = .92 * (1 - ease(seg(u, .05, .3))); return yF; };
  const uv = K.add(new THREE.PointLight(0x8a4dff, 0, .5)); uv.position.set(.11, .2, .12);
  const lamp = K.add(new THREE.Mesh(new THREE.BoxGeometry(.08, .018, .03), new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: .5, emissive: 0x6a2dff, emissiveIntensity: 0 }))); lamp.position.set(.11, .2, .1);
  const luzUV = v => { uv.intensity = v * .6; lamp.material.emissiveIntensity = v * 1.2; lamp.visible = v > .01; silica.material.emissiveIntensity = v * .35; M.forEach(s => s.m.material.color.set(v > .5 ? 0x2b2350 : s.c)); };
  const rO = K.rotulo("origem: mistura verde · padrão amarelo · padrão azul", .14, .05, .02), rF = K.rotulo("frente do eluente", .22, .18, .03), rAm = K.rotulo(`amarelo · Rf ≈ ${String(RF.am).replace(".", ",")}`, .22, .085, .03), rAz = K.rotulo(`azul · Rf ≈ ${String(RF.az).replace(".", ",")}`, .22, .13, .03), rU = K.rotulo("luz UV: as manchas aparecem escuras", .11, .24, .1);
  const so = () => [rO, rF, rAm, rAz, rU].forEach(r => r.visible = false);
  return { titulo: "Cromatografia em camada delgada: um corante verde", passos: [
    ["Marcar a origem e aplicar as amostras", "A placa tem uma camada fina de sílica (fase estacionária). A lápis, marca-se a origem e aplicam-se gotinhas: o corante verde (a mistura) e os padrões amarelo e azul.", 3, k => { so(); luzUV(0); ir(fora, fora, 1); frente(-1); M.forEach(s => s.m.position.y = yO); verde.material.opacity = .92; tampa.visible = false; rO.visible = k > .3; }],
    ["Colocar a placa na cuba e tampar", "O eluente (fase móvel) fica abaixo da linha de origem. Com a cuba tampada, o ar dentro fica saturado de vapor e a corrida sai regular.", 3, k => { so(); ir(fora, dentro, ease(k)); tampa.visible = k > .8; }],
    ["O eluente sobe e separa as manchas", "O eluente sobe pela sílica por capilaridade. Cada corante se divide entre ficar preso na sílica (adsorção) e ir com o eluente: o que fica menos preso sobe mais. O verde se separa em amarelo e azul.", 7, k => { so(); ir(dentro, dentro, 1); tampa.visible = true; sobe(ease(k)); }],
    ["Retirar, marcar a frente e revelar no UV", "Retira-se a placa e marca-se a frente do eluente. Substâncias incolores aparecem como manchas escuras sob luz UV, porque apagam o brilho verde do indicador da sílica.", 4, k => { so(); tampa.visible = k < .2; sobe(1); ir(dentro, mostra, ease(seg(k, 0, .4))); luzUV(ease(seg(k, .45, .7))); rU.visible = k > .6; }],
    ["Resultado: comparar os Rf", "Rf = distância da mancha ÷ distância da frente. As manchas da mistura têm os mesmos Rf dos padrões: o verde tinha corante amarelo e azul. (Valores ilustrativos: o Rf depende do eluente e da placa.)", 3.5, k => { so(); luzUV(0); sobe(1); ir(mostra, mostra, 1); tampa.visible = false; rF.visible = rAm.visible = rAz.visible = k > .3; }]
  ] };
};

/* ---------- bloco 3 das fichas curtas ---------- */
C.coluna = K => {
  mesa(K, .55, .32); K.peca("suporte", 0, 0, -.07); const vid = K.M.vidro(), Mx = (geo, mat, x, y, z) => { const o = K.add(new THREE.Mesh(geo, mat)); o.position.set(x, y, z); return o; };
  const X = 0, Z = .02, R = .024, yB = .15, yT = .44;
  Mx(new THREE.CylinderGeometry(R, R, yT - yB, 32, 1, true), vid, X, (yT + yB) / 2, Z); Mx(new THREE.CylinderGeometry(R, .003, .03, 32, 1, true), vid, X, yB - .015, Z); Mx(new THREE.CylinderGeometry(.003, .002, .04, 12), vid, X, yB - .05, Z);
  const torn = Mx(new THREE.BoxGeometry(.022, .006, .006), new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: .4 }), X, yB - .04, Z);
  const garra = Mx(new THREE.BoxGeometry(.012, .012, .07), new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: .7, roughness: .35 }), X, yT - .05, Z - .04);
  const yS0 = yB + .006, yS1 = yT - .07; Mx(new THREE.CylinderGeometry(R * .93, R * .93, .006, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), X, yB + .003, Z);
  Mx(new THREE.CylinderGeometry(R * .93, R * .93, yS1 - yS0, 32), new THREE.MeshStandardMaterial({ color: 0xf3f1ea, roughness: 1, transparent: true, opacity: .92 }), X, (yS0 + yS1) / 2, Z);
  Mx(new THREE.CylinderGeometry(R * .93, R * .93, .008, 24), new THREE.MeshStandardMaterial({ color: 0xd9c9a0, roughness: 1 }), X, yS1 + .004, Z);
  const elu = Mx(new THREE.CylinderGeometry(R * .92, R * .92, 1, 24), new THREE.MeshPhysicalMaterial({ color: 0xeaf6fb, transparent: true, opacity: .45, roughness: .05, depthWrite: false }), X, 0, Z);
  const eluNivel = h => { elu.visible = h > .002; elu.scale.y = Math.max(h, .001); elu.position.y = yS1 + .008 + h / 2; };
  const banda = cor => { const m = Mx(new THREE.CylinderGeometry(R * .95, R * .95, .016, 32), new THREE.MeshStandardMaterial({ color: cor, roughness: .9, transparent: true, opacity: .95 }), X, yS1, Z); m.renderOrder = 3; return m; };
  const bL = banda(0xf28c28), bV = banda(0x2f8a3a), bMix = banda(0x4f6a22);
  const poe = (b, f, larg = 1) => { b.visible = f >= 0 && f <= 1; b.position.y = lerp(yS1 - .004, yS0 + .006, Math.max(0, Math.min(1, f))); b.scale.set(1, larg, 1); };
  const pinga = K.fluxo([[X, yB - .07, Z], [X, .07, Z]], { n: 6, r: .0022, vel: 1, gota: true });
  const est = K.peca("estante", .0, 0, Z + .0, { s: .9 }); const tubos = [0, 1, 2].map(i => K.vaso("tubo", 0, .0, Z, { s: 1 }));
  const rack = x => tubos.forEach((t, i) => t.position.set(X + (i - x) * .035, .012, Z)), estPos = x => est.position.set(X + (1 - x) * .035, 0, Z);
  const rS = K.rotulo("sílica: fase estacionária", .12, (yS0 + yS1) / 2, Z), rE = K.rotulo("eluente: fase móvel", .12, yS1 + .03, Z), rL = K.rotulo("caroteno (laranja): sai primeiro", .14, .11, Z), rV = K.rotulo("clorofila (verde): mais presa à sílica", -.14, .2, Z), rT = K.rotulo("frações recolhidas em tubos", .15, .13, Z);
  const so = () => [rS, rE, rL, rV, rT].forEach(r => r.visible = false), cores = ["#f2a03a", "#eef4f6", "#3f9a4a"];
  const encher = (a, b, c) => [a, b, c].forEach((h, i) => tubos[i].camadas(h > .001 ? [[0, h, cores[i], .7]] : []));
  return { titulo: "Cromatografia em coluna: pigmentos da folha", passos: [
    ["A coluna empacotada", "Um tubo de vidro com algodão no fundo, sílica (fase estacionária) e uma camada de areia por cima. Embaixo, uma torneira e tubos para recolher as frações.", 3, k => { so(); poe(bL, -1); poe(bV, -1); poe(bMix, -1); eluNivel(0); pinga.ligar(false); rack(0); estPos(0); encher(0, 0, 0); rS.visible = k > .3; }],
    ["Aplicar a amostra no topo", "O extrato da folha (verde-escuro, mistura de caroteno e clorofilas) entra como uma faixa fina sobre a areia.", 2.5, k => { so(); poe(bMix, 0, ease(k)); eluNivel(0); rS.visible = true; }],
    ["Adicionar o eluente e abrir a torneira", "O eluente desce pela sílica e arrasta os pigmentos. O caroteno, apolar, fica pouco preso à sílica e desce rápido; as clorofilas, mais polares, descem devagar. A faixa se divide.", 6, k => { so(); eluNivel(.04); pinga.ligar(true); const u = ease(k); poe(bMix, u < .12 ? 0 : -1); poe(bL, u < .12 ? -1 : u * .95, 1 + u * .6); poe(bV, u < .12 ? -1 : u * .32, 1 + u * .4); rack(0); estPos(0); encher(0, 0, 0); rE.visible = true; rV.visible = k > .6; }],
    ["Recolher as frações", "A faixa laranja chega ao fim e cai no primeiro tubo. Depois, um eluente mais polar faz a clorofila descer: ela vai para o terceiro tubo. Entre elas, sai só eluente.", 7, k => { so(); eluNivel(.04); pinga.ligar(true); const u = ease(k); poe(bL, .95 + u * .5 > 1.02 ? -1 : .95 + u * .5); poe(bV, .32 + u * .75, 1.4); const t = u < .35 ? 0 : u < .62 ? 1 : 2; rack(t); estPos(t); encher(.05 * Math.min(1, u / .35), u > .35 ? .04 * Math.min(1, (u - .35) / .27) : 0, u > .62 ? .05 * ((u - .62) / .38) : 0); rL.visible = k < .4; }],
    ["Resultado: cada pigmento num tubo", "Laranja (caroteno) no primeiro tubo, só eluente no segundo, verde (clorofila) no terceiro. A coluna separa quantidades maiores que a CCD, por isso é usada para purificar.", 3, k => { so(); eluNivel(.01); pinga.ligar(false); poe(bL, -1); poe(bV, -1); poe(bMix, -1); rack(1); estPos(1); encher(.05, .04, .05); rT.visible = rS.visible = k > .3; }]
  ] };
};

/* cromatógrafos (gás e líquido): o caminho, as faixas de cada componente e o cromatograma desenhado na tela */
C.cromInstr = (K, tipo) => {
  const cg = tipo === "cg"; mesa(K, .8, .4); const cinza = new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: .45, metalness: .15 }), escuro = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .5 }), aco = new THREE.MeshStandardMaterial({ color: 0xb9c0c6, metalness: .9, roughness: .25 });
  const Bx = (w, h, d, m, x, y, z) => { const o = K.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); o.position.set(x, y, z); o.castShadow = true; return o; };
  const tubo = (pts, r, m) => K.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), 40, r, 8), m));
  /* tela com o cromatograma */
  const cv = document.createElement("canvas"); cv.width = 640; cv.height = 380; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  Bx(.32, .21, .02, escuro, .32, .17, -.02); const tela = K.add(new THREE.Mesh(new THREE.PlaneGeometry(.3, .19), new THREE.MeshBasicMaterial({ map: tx }))); tela.position.set(.32, .17, -.0095); Bx(.03, .07, .03, escuro, .32, .03, -.02);
  const PK = cg ? [["etanol", .42, .8], ["heptano", .6, .55], ["tolueno", .8, .7]] : [["vitamina C", .22, .45], ["cafeína", .48, .9], ["benzoato", .72, .6]], COR = [0xd64545, 0x2f7dd6, 0x2f9a5a], CSS = ["#d64545", "#2f7dd6", "#2f9a5a"];
  const traco = u => { const g = cv.getContext("2d"), W = cv.width, H = cv.height, x0 = 50, y0 = H - 50, w = W - 80, h = H - 110; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.strokeStyle = "#9aa3ab"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 30); g.lineTo(x0, y0); g.lineTo(x0 + w, y0); g.stroke();
    g.fillStyle = "#334"; g.font = "600 22px system-ui"; g.fillText(cg ? "Cromatograma (CG)" : "Cromatograma (HPLC, UV 254 nm)", x0 + 8, 26); g.font = "18px system-ui"; g.fillText("tempo (min) →", x0 + w - 130, y0 + 34); for (let m = 0; m <= 10; m += 2) g.fillText(String(m), x0 + w * m / 10 - 5, y0 + 20);
    g.strokeStyle = "#111"; g.lineWidth = 3; g.beginPath(); const N = Math.floor(w * Math.min(1, u)); for (let i = 0; i <= N; i++) { const t = i / w; let y = 0; PK.forEach(([, c, a]) => y += a * Math.exp(-((t - c) ** 2) / (2 * .011 ** 2))); const px = x0 + i, py = y0 - 2 - y * h; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
    PK.forEach(([n, c, a], i) => { if (u < c + .02) return; g.fillStyle = CSS[i]; g.font = "700 20px system-ui"; g.textAlign = "center"; g.fillText(n, x0 + w * c, y0 - a * h - 12); g.font = "16px system-ui"; g.fillText((c * 10).toFixed(1).replace(".", ",") + " min", x0 + w * c, y0 - a * h + 6 - 40 < 40 ? 60 : y0 - a * h - 34); g.textAlign = "left"; }); tx.needsUpdate = true; };
  /* caminho por onde as faixas passam */
  let curva, base = [];
  if (cg) {
    { const vid = new THREE.MeshPhysicalMaterial({ color: 0xcfe6ff, transparent: true, opacity: .18, roughness: .05, depthWrite: false }); const f = K.add(new THREE.Mesh(new THREE.BoxGeometry(.26, .22, .2), [cinza, cinza, cinza, cinza, vid, cinza])); f.position.set(-.06, .11, 0); const fundo = K.add(new THREE.Mesh(new THREE.PlaneGeometry(.25, .21), new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: .8 }))); fundo.position.set(-.06, .11, -.098); const res = K.add(new THREE.Mesh(new THREE.TorusGeometry(.085, .004, 8, 48), new THREE.MeshStandardMaterial({ color: 0x8a2a1a, emissive: 0xff5a1a, emissiveIntensity: 0 }))); res.position.set(-.06, .12, -.085); K.anims.push(() => { res.material.emissiveIntensity = K.S.forno || 0; }); }
    class Helice extends THREE.Curve { getPoint(t, o = new V3()) { const a = t * PI * 2 * 6; return o.set(-.06 + Math.cos(a) * .07, .12 + Math.sin(a) * .07, -.07 + .15 * t); } }
    curva = new Helice(); K.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 600, .0018, 6), new THREE.MeshStandardMaterial({ color: 0xc7863a, metalness: .6, roughness: .35 })));
    const cil = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .3, 32), new THREE.MeshStandardMaterial({ color: 0x8a96a3, metalness: .5, roughness: .4 }))); cil.position.set(-.36, .15, -.05); Bx(.03, .03, .03, aco, -.36, .315, -.05);
    tubo([[-.36, .33, -.05], [-.3, .36, -.03], [-.12, .27, -.02], [-.11, .225, 0]], .0022, aco);
    const inj = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.012, .014, .03, 20), aco)); inj.position.set(-.11, .235, 0); Bx(.05, .025, .05, escuro, .03, .232, 0);
    base = [K.rotulo("cilindro de gás de arraste (hélio ou N₂)", -.36, .36, -.05), K.rotulo("injetor quente (≈ 250 °C)", -.17, .3, 0), K.rotulo("forno com a coluna enrolada", -.06, .02, .12), K.rotulo("detector", .05, .27, 0), K.rotulo("computador: cromatograma", .32, .3, -.02)];
  } else {
    Bx(.12, .07, .14, cinza, -.32, .035, 0); Bx(.12, .07, .14, cinza, -.32, .105, 0); [-.35, -.29].forEach((x, i) => { const f = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.018, .02, .07, 24), new THREE.MeshPhysicalMaterial({ color: i ? 0xf3f6f8 : 0xe0f0ff, transparent: true, opacity: .6, roughness: .05 }))); f.position.set(x, .175, 0); });
    const pist = [0, 1].map(i => { const p = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .03, 12), aco)); p.rotation.z = PI / 2; p.position.set(-.25, .03 + i * .03, .072); return p; }); K.anims.push(t => { if (K.S.bomba) pist.forEach((p, i) => p.position.x = -.25 + Math.sin(t * 9 + i * PI) * .006); });
    Bx(.18, .1, .1, cinza, -.08, .05, 0); Bx(.03, .03, .03, escuro, -.18, .12, .03);
    const col = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .14, 20), aco)); col.rotation.z = PI / 2; col.position.set(-.08, .07, .056);
    Bx(.06, .08, .1, cinza, .12, .04, 0); tubo([[-.26, .07, .05], [-.2, .1, .06], [-.18, .12, .045]], .0018, aco); tubo([[-.18, .105, .045], [-.16, .07, .056], [-.15, .07, .056]], .0018, aco); tubo([[-.01, .07, .056], [.04, .07, .05], [.09, .05, .05]], .0018, aco);
    curva = new THREE.LineCurve3(new V3(-.15, .07, .064), new V3(-.01, .07, .064));
    base = [K.rotulo("frascos da fase móvel (água e metanol)", -.32, .24, 0), K.rotulo("bomba de alta pressão", -.38, .02, .1), K.rotulo("injetor", -.18, .16, .03), K.rotulo("coluna C18 (aço)", -.08, .11, .07), K.rotulo("detector UV", .12, .11, 0), K.rotulo("computador: cromatograma", .32, .3, -.02)];
  }
  const faixas = COR.map(c => { const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.0055, 10, 8), new THREE.MeshBasicMaterial({ color: c })); g.add(s); } K.add(g); return g; });
  const poeF = u => faixas.forEach((g, j) => { const c = PK[j][1], t = u / c; g.visible = t > 0 && t < 1; if (!g.visible) return; g.children.forEach((s, i) => { const tt = Math.max(0, Math.min(1, t - (i - 3) * .004 * (1 + t * 2))); s.position.copy(curva.getPointAt(tt)); }); });
  const misto = u => faixas.forEach((g, j) => { g.visible = u > 0; g.children.forEach((s, i) => s.position.copy(curva.getPointAt(Math.max(0, .004 * (i - 3) + .012)))); });
  const pres = K.rotulo("pressão ≈ 150 bar", -.25, .0, .14), rTr = K.rotulo("tempo de retenção: identifica a substância", .32, .3, .0), rAr = K.rotulo("área do pico: indica a quantidade", .32, .05, .0);
  const seringa = cg ? (() => { const s = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .06, 12), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .5 })); c.position.y = .03; const ag = new THREE.Mesh(new THREE.CylinderGeometry(.0006, .0006, .03, 6), aco); ag.position.y = -.015; s.add(c, ag); K.add(s); return s; })() : null;
  const so = () => { base.forEach(r => r.visible = false); [pres, rTr, rAr].forEach(r => r.visible = false); }, sy = v => { if (seringa) seringa.position.set(-.11, .265 + .05 * (1 - v), 0); };
  traco(0);
  const titulo = cg ? "Cromatografia gasosa: o que tem na gasolina" : "Cromatografia líquida (HPLC): cafeína num refrigerante";
  const passos = cg ? [
    ["Conhecer o cromatógrafo", "Cilindro de gás de arraste (fase móvel), injetor quente, forno com uma coluna longa e fina enrolada (com a fase estacionária por dentro), detector e computador.", 4, k => { so(); base.forEach((r, i) => r.visible = k > i * .15); poeF(-1); faixas.forEach(f => f.visible = false); sy(0); traco(0); }],
    ["Injetar a amostra", "Com uma microsseringa, injeta-se cerca de 1 microlitro de gasolina no injetor quente: tudo vira vapor na hora e entra na coluna junto com o gás.", 3, k => { so(); sy(ease(k)); misto(k > .6 ? 1 : 0); traco(0); }],
    ["O gás leva os vapores pela coluna", "Cada substância se divide entre o gás (fase móvel) e o filme da coluna (fase estacionária). Quem é mais volátil e interage menos chega antes ao detector. O forno vai esquentando para acelerar as últimas.", 9, k => { so(); sy(0); K.S.forno = .3 + .7 * k; const u = ease(k) * .95; poeF(u); traco(u); }],
    ["Resultado: ler o cromatograma", "Cada pico é uma substância. O tempo de retenção identifica (comparando com padrões) e a área do pico mede a quantidade. Assim se confere, por exemplo, se a gasolina tem o teor certo de etanol.", 3.5, k => { so(); faixas.forEach(f => f.visible = false); traco(1); rTr.visible = rAr.visible = k > .3; }]
  ] : [
    ["Conhecer o cromatógrafo líquido", "Frascos da fase móvel, bomba de alta pressão, injetor, coluna de aço cheia de partículas muito finas (fase estacionária C18), detector de luz UV e computador.", 4, k => { so(); base.forEach((r, i) => r.visible = k > i * .13); K.S.bomba = false; faixas.forEach(f => f.visible = false); traco(0); }],
    ["A bomba empurra a fase móvel", "As partículas da coluna são tão pequenas que o líquido só passa sob alta pressão: cerca de 150 vezes a pressão do ar.", 3, k => { so(); K.S.bomba = true; pres.visible = true; traco(0); }],
    ["Injetar a amostra", "Um pouco do refrigerante filtrado (sem gás) entra no fluxo da fase móvel e segue para a coluna.", 2.5, k => { so(); K.S.bomba = true; pres.visible = true; misto(k > .4 ? 1 : 0); traco(0); }],
    ["Separação na coluna e detecção no UV", "Na fase C18, apolar, as substâncias mais polares saem primeiro. Ao sair da coluna, cada uma absorve luz UV no detector e vira um pico no cromatograma.", 9, k => { so(); K.S.bomba = true; const u = ease(k) * .95; poeF(u); traco(u); }],
    ["Resultado: identificar e medir", "O tempo de retenção identifica cada pico e a área mede a quantidade (comparando com padrões de concentração conhecida). É assim que se confere a cafeína declarada no rótulo.", 3.5, k => { so(); K.S.bomba = k < .5; faixas.forEach(f => f.visible = false); traco(1); rTr.visible = rAr.visible = k > .3; }]
  ];
  return { titulo, passos };
};

C.adsorcao = K => {
  mesa(K, .55, .32); K.peca("funil-vidro", .1, .13, .145); const erl = K.vaso("erlenmeyer", .1, 0, .145);
  const papel = K.add(new THREE.Mesh(new THREE.ConeGeometry(.038, .045, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xfbfbf7, roughness: 1, side: THREE.DoubleSide }))); papel.rotation.x = PI; papel.position.set(.1, .231, .145);
  const P0 = new V3(-.12, 0, .14), bq = K.vaso("bequer", -.12, 0, .14, { s: 1.2 }), bas = K.peca("bastao", -.12, .12, .14, { rz: .3 });
  const carv = K.lote("carvao", 150, () => { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .03; return { pos: new V3(Math.cos(a) * r, .01 + rnd() * .07, Math.sin(a) * r), s: .0026, top: new V3(Math.cos(a) * r, .1 + rnd() * .01, Math.sin(a) * r), cone: new V3(.1 + Math.cos(a) * r * .5, .214 + (r / .03) * .02, .145 + Math.sin(a) * r * .5) }; });
  const jato = K.fluxo([[-.055, .24, .145], [.03, .27, .145], [.1, .24, .145]], { cor: 0x9fd0ff, r: .0026, vel: .9, op: .9, jato: true }), pinga = K.fluxo([[.1, .13, .145], [.1, .03, .145]], { n: 6, r: .0022, vel: .9, gota: true });
  const cor = u => "#" + new THREE.Color("#2f5fd0").lerp(new THREE.Color("#e9f3f8"), Math.round(u * 10) / 10).getHexString();
  /* lupa: um grão de carvão ampliado, com poros, e as moléculas do corante grudando na superfície */
  const lupa = new THREE.Group(); lupa.position.set(-.12, .27, .02); K.add(lupa);
  const grao = new THREE.Mesh(new THREE.IcosahedronGeometry(.035, 2), new THREE.MeshStandardMaterial({ color: 0x232326, roughness: .9, flatShading: true })); { const p = grao.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i); v.multiplyScalar(1 + (Math.sin(v.x * 300) * Math.cos(v.y * 260)) * .12); p.setXYZ(i, v.x, v.y, v.z); } grao.geometry.computeVertexNormals(); } lupa.add(grao);
  const anel = new THREE.Mesh(new THREE.TorusGeometry(.06, .004, 10, 48), new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: .5 })); lupa.add(anel);
  const mols = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.003, 8, 6), new THREE.MeshBasicMaterial({ color: 0x2f5fd0 })); const d = new V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(); m.userData = { de: d.clone().multiplyScalar(.05 + rnd() * .006), para: d.clone().multiplyScalar(.036) }; lupa.add(m); mols.push(m); }
  const gruda = u => mols.forEach((m, i) => { const v = ease(Math.max(0, Math.min(1, u * 1.6 - i / 40 * .6))); m.position.lerpVectors(m.userData.de, m.userData.para, v); });
  K.anims.push(t => { lupa.rotation.y = t * .3; });
  const rL = K.rotulo("ampliado: o corante gruda na superfície dos poros", -.12, .35, .02), rF = K.rotulo("filtrado: água sem cor", .2, .05, .145), rR = K.rotulo("no papel: carvão com o corante preso", .2, .28, .145);
  const so = () => [rL, rF, rR].forEach(r => r.visible = false), emBq = f => carv.mover((i, p) => ({ pos: bq.localToWorld((f ? f(p) : p.pos).clone()).sub(K.g.position) }));
  return { titulo: "Adsorção: carvão ativado tira a cor da água", passos: [
    ["Água com corante", "O corante está dissolvido: é uma solução azul, uma fase só. Filtrar não adianta, porque as moléculas do corante passam pelo papel.", 2.5, k => { so(); lupa.visible = false; bq.position.copy(P0); bq.rotation.z = 0; bq.camadas([[0, .07, cor(0), .6]]); erl.camadas([]); jato.ligar(false); pinga.ligar(false); carv.mover((i, p) => ({ pos: p.top, s: 0 })); bas.visible = false; }],
    ["Adicionar carvão ativado", "O carvão ativado é cheio de poros minúsculos: 1 grama tem uma superfície de centenas de metros quadrados.", 2.5, k => { so(); carv.mover((i, p) => ({ pos: bq.localToWorld(p.top.clone().lerp(p.pos, ease(k))).sub(K.g.position), s: p.s })); }],
    ["Agitar: o corante gruda no carvão", "As moléculas do corante ficam presas na superfície dos poros (adsorção: na superfície, não dentro do sólido, como na absorção). A cor some aos poucos.", 6, k => { so(); bas.visible = true; bas.position.set(-.12 + Math.cos(k * 20) * .012, .12, .14 + Math.sin(k * 20) * .012); lupa.visible = true; gruda(k); rL.visible = true; bq.camadas([[0, .07, cor(ease(k) * .9), .6 - .2 * k]]); emBq(p => new V3(p.pos.x * Math.cos(k * 9), p.pos.y, p.pos.z)); }],
    ["Filtrar para tirar o carvão", "O carvão, agora com o corante preso, é um sólido insolúvel: a filtração o separa. O filtrado sai sem cor.", 6, k => { so(); bas.visible = false; lupa.visible = false; const u = ease(seg(k, 0, .15)); bq.rotation.z = -u * .95; bq.position.set(-.12 + u * .085, u * .17, .145); jato.ligar(k > .12 && k < .75); pinga.ligar(k > .2);
      bq.camadas([[0, .07 * (1 - ease(seg(k, .12, .75))), cor(.9), .45]]); erl.camadas([[0, .05 * ease(seg(k, .25, 1)), "#e9f3f8", .4]]); carv.mover((i, p) => { const v = ease(seg(k, .2 + i / 150 * .4, .5 + i / 150 * .4)); return { pos: bq.localToWorld(p.pos.clone()).sub(K.g.position).lerp(p.cone, v), s: p.s }; }); }],
    ["Resultado: água sem cor", "O corante não sumiu: ele ficou preso no carvão, retido no papel. É o mesmo princípio dos filtros de água com carvão e das máscaras contra gases.", 3, k => { so(); jato.ligar(false); pinga.ligar(k < .5); bq.rotation.z = 0; bq.position.copy(P0); bq.camadas([]); erl.camadas([[0, .05, "#e9f3f8", .4]]); carv.mover((i, p) => ({ pos: p.cone, s: p.s })); rF.visible = rR.visible = k > .3; }]
  ] };
};

C.dialise = K => {
  mesa(K, .3, .24); const bq = K.vaso("bequer", 0, 0, 0, { s: 2.1 }); bq.camadas([[0, .08, "#e9f4f8", .35]]);
  const bas = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .17, 12), K.M.vidro())); bas.rotation.z = PI / 2; bas.position.set(0, .2, 0); const saco = K.add(new THREE.Mesh(new THREE.CapsuleGeometry(.018, .07, 8, 24), new THREE.MeshPhysicalMaterial({ color: 0xe8dcb0, transparent: true, opacity: .5, roughness: .35, depthWrite: false, side: THREE.DoubleSide }))); saco.position.set(0, .08, 0);
  const amido = K.add(new THREE.Mesh(new THREE.CapsuleGeometry(.0165, .068, 8, 20), new THREE.MeshPhysicalMaterial({ color: 0xf7f7f2, transparent: true, opacity: .35, roughness: .5, depthWrite: false }))); amido.position.copy(saco.position);
  const fio = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.0012, .0012, .075, 6), new THREE.MeshStandardMaterial({ color: 0x8a6a3a }))); fio.position.set(0, .162, 0); const no = K.add(new THREE.Mesh(new THREE.SphereGeometry(.004, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd9c89a }))); no.position.set(0, .126, 0);
  const n = 70, peq = new THREE.InstancedMesh(new THREE.SphereGeometry(.0022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), n), d = new THREE.Object3D(), P = [];
  for (let i = 0; i < n; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .013, y = .05 + rnd() * .06, a2 = rnd() * 6.3, r2 = .028 + rnd() * .022; P.push({ de: new V3(Math.cos(a) * r, y, Math.sin(a) * r), para: new V3(Math.cos(a2) * r2, .01 + rnd() * .12, Math.sin(a2) * r2), sai: i % 2 === 0, f: rnd() }); peq.setColorAt(i, new THREE.Color(i % 4 < 2 ? 0x7c4dff : 0x2fb36b)); } K.add(peq);
  const grandes = new THREE.InstancedMesh(new THREE.SphereGeometry(.0042, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf0ead2, roughness: .6 }), 22), G = []; for (let i = 0; i < 22; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .011; G.push(new V3(Math.cos(a) * r, .05 + rnd() * .06, Math.sin(a) * r)); } K.add(grandes);
  const mexe = (t, u) => { for (let i = 0; i < n; i++) { const p = P[i], v = p.sai ? ease(Math.max(0, Math.min(1, u * 1.3 - p.f * .3))) : 0, q = p.de.clone().lerp(p.para, v); q.x += Math.sin(t * 3 + i) * .0015; q.z += Math.cos(t * 2.6 + i) * .0015; d.position.copy(q); d.updateMatrix(); peq.setMatrixAt(i, d.matrix); } peq.instanceMatrix.needsUpdate = true;
    G.forEach((g, i) => { d.position.set(g.x + Math.sin(t * 1.4 + i) * .002, g.y + Math.cos(t * 1.2 + i) * .002, g.z); d.updateMatrix(); grandes.setMatrixAt(i, d.matrix); }); grandes.instanceMatrix.needsUpdate = true; };
  let U = 0; K.anims.push(t => mexe(t, U));
  const iodo = K.fluxo([[.045, .24, .02], [.045, .14, .02]], { n: 6, cor: 0x9a5a1a, r: .0022, vel: 1, gota: true });
  const rB = K.rotulo("bolsa de diálise: membrana com poros minúsculos", .1, .23, 0), rP = K.rotulo("íons do sal (pequenos): atravessam", .1, .04, 0), rG = K.rotulo("amido (moléculas enormes): fica dentro", -.1, .14, 0), rT = K.rotulo("fora: o iodo não fica azul, o amido não saiu", .1, .2, 0);
  const so = () => [rB, rP, rG, rT].forEach(r => r.visible = false);
  return { titulo: "Diálise: separar o sal do amido", passos: [
    ["Montar a bolsa de diálise", "Um saquinho de membrana semipermeável recebe uma mistura de amido e sal dissolvidos em água. Ele fica pendurado num béquer com água destilada.", 3, k => { so(); U = 0; amido.material.color.set(0xf7f7f2); bq.camadas([[0, .08, "#e9f4f8", .35]]); iodo.ligar(false); rB.visible = k > .3; }],
    ["Os íons pequenos atravessam a membrana", "Os íons Na⁺ e Cl⁻ cabem nos poros e passam para fora por difusão: vão de onde estão mais concentrados para onde há menos. As moléculas de amido são grandes demais.", 7, k => { so(); U = ease(k) * .8; rP.visible = rG.visible = k > .3; }],
    ["Esperar o equilíbrio", "Com o tempo, a concentração de sal fica igual dentro e fora. Trocando a água de fora várias vezes, quase todo o sal sai.", 3, k => { so(); U = .8 + .2 * ease(k); rP.visible = rG.visible = true; }],
    ["Testar com iodo", "Gotas de iodo na água de fora não ficam azuis: não há amido lá. Dentro da bolsa, o iodo (que atravessa a membrana) deixa o amido azul-escuro.", 4, k => { so(); U = 1; iodo.ligar(k < .5); bq.camadas([[0, .08, "#f1e3b8", .4]]); amido.material.color.set("#" + new THREE.Color("#f7f7f2").lerp(new THREE.Color("#1a237e"), ease(seg(k, .3, 1))).getHexString()); amido.material.opacity = .35 + .5 * ease(seg(k, .3, 1)); rT.visible = k > .5; }],
    ["Resultado: tamanho de partícula separa", "A diálise separa partículas pequenas (íons, ureia) de grandes (amido, proteínas) por uma membrana. É o que a máquina de hemodiálise faz pelo sangue de quem tem os rins doentes.", 3, k => { so(); U = 1; iodo.ligar(false); amido.material.color.set(0x1a237e); amido.material.opacity = .85; bq.camadas([[0, .08, "#f1e3b8", .4]]); rG.visible = rP.visible = k > .3; }]
  ] };
};

/* ---------- bloco 4: membranas, troca iônica e eletroforese ---------- */
/* célula com membrana no meio: alimentação à esquerda, permeado à direita */
C.membrana = (K, tipo) => {
  const RO = tipo === "osmose-reversa", UF = tipo === "ultrafiltracao";
  mesa(K, .45, .3); const y0 = .03, W = .155, D = .05, H = .15, vid = K.M.vidro();
  const cx = new THREE.Mesh(new THREE.BoxGeometry(W * 2 + .01, H, D * 2), new THREE.MeshPhysicalMaterial({ color: 0xe8f6ff, transparent: true, opacity: .14, roughness: .03, depthWrite: false, side: THREE.DoubleSide })); cx.position.set(0, y0 + H / 2, 0); K.add(cx);
  const base = K.add(new THREE.Mesh(new THREE.BoxGeometry(W * 2 + .03, y0, D * 2 + .02), new THREE.MeshStandardMaterial({ color: 0x5d6670, roughness: .5, metalness: .3 }))); base.position.y = y0 / 2;
  const tm = document.createElement("canvas"); tm.width = tm.height = 256; { const g = tm.getContext("2d"); g.fillStyle = "#e9e3d2"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#9a927c"; for (let y = 4; y < 256; y += 10) for (let x = 4; x < 256; x += 10) { g.beginPath(); g.arc(x + (y % 20 ? 5 : 0), y, UF ? 2.6 : 1.4, 0, 7); g.fill(); } }
  const tx = new THREE.CanvasTexture(tm); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 3);
  const mem = K.add(new THREE.Mesh(new THREE.BoxGeometry(.003, H - .004, D * 2 - .004), new THREE.MeshStandardMaterial({ map: tx, transparent: true, opacity: .72, roughness: .9, depthWrite: false }))); mem.position.set(0, y0 + H / 2, 0);
  const corAg = RO ? 0xbfe3f7 : UF ? 0xfaf6ea : 0xd9eef7;
  const liq = s => { const m = K.add(new THREE.Mesh(new THREE.BoxGeometry(W - .004, 1, D * 2 - .004), new THREE.MeshPhysicalMaterial({ color: corAg, transparent: true, opacity: .32, roughness: .05, depthWrite: false }))); m.position.x = s * (W / 2 + .002); return m; };
  const LL = liq(-1), LR = liq(1); let hL = .1, hR = 0;
  const nivel = (a, b) => { hL = a; hR = b; [[LL, a], [LR, b]].forEach(([m, h]) => { m.visible = h > .002; m.scale.y = Math.max(h, .001); m.position.y = y0 + h / 2; }); };
  /* pistão que pressiona o lado da alimentação */
  const pis = new THREE.Group(), aco = new THREE.MeshStandardMaterial({ color: 0xaab3bb, metalness: .8, roughness: .3 });
  const placa = new THREE.Mesh(new THREE.BoxGeometry(W - .008, .008, D * 2 - .008), aco), haste = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .14, 16), aco), pega = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .06, 12), new THREE.MeshStandardMaterial({ color: 0x222 })); haste.position.y = .074; pega.rotation.x = PI / 2; pega.position.y = .144; pis.add(placa, haste, pega); pis.position.x = -W / 2 - .002; K.add(pis);
  const seta = K.add(new THREE.Mesh(new THREE.ConeGeometry(.012, .03, 20), new THREE.MeshStandardMaterial({ color: 0xe53935, emissive: 0xe53935, emissiveIntensity: .4 }))); seta.rotation.z = PI; seta.position.set(-W / 2, 0, D + .02);
  const poePis = (on, k) => { pis.visible = seta.visible = on; pis.position.y = y0 + hL + .005; seta.position.y = y0 + hL + .06 + Math.sin(k * 30) * .004; };
  /* partículas: [nome, cor, raio, quantidade, passa (0 a 1), forma] */
  const TIPOS = RO ? [["água", 0x3a8fd8, .0028, 70, 1], ["Na⁺", 0x8e5bd8, .0035, 22, 0], ["Cl⁻", 0x2fae5a, .0045, 22, 0]]
    : UF ? [["água", 0x3a8fd8, .0026, 60, 1], ["lactose e sais", 0xffffff, .0032, 26, 1], ["proteínas", 0xf2b705, .009, 12, 0], ["bactérias", 0xd86a3a, .006, 6, 0, "bast"]]
    : [["água", 0x3a8fd8, .0026, 60, 1], ["Na⁺ e Cl⁻", 0x8e5bd8, .0035, 24, .55], ["Ca²⁺ e Mg²⁺", 0xf08a12, .0055, 16, .06], ["SO₄²⁻", 0xd23c3c, .006, 8, .03]];
  const d = new THREE.Object3D(), grupos = TIPOS.map(([n, c, r, q, pas, f]) => { const geo = f === "bast" ? new THREE.CapsuleGeometry(r * .45, r * 1.6, 4, 8) : new THREE.SphereGeometry(r, 10, 8); const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: .4 }), q); im.renderOrder = 2; K.add(im);
    const P = Array.from({ length: q }, (_, i) => ({ a: new V3(rnd(), rnd(), rnd()), b: new V3(rnd(), rnd(), rnd()), f: rnd(), passa: rnd() < pas, ini: RO && n === "água" && i % 3 === 0 ? 1 : -1, osm: rnd() < .45 })); return { im, P, r }; });
  let U = 0, O = 0; const lado = (s, v, h, r) => new V3(s < 0 ? -W + .006 + v.x * (W - .014) : .006 + v.x * (W - .014), y0 + r + v.y * Math.max(.001, h - 2 * r), -D + .006 + v.z * (D * 2 - .012));
  K.anims.push(t => grupos.forEach(({ im, P, r }, gi) => { P.forEach((p, i) => { let s = p.ini, v;
      if (s > 0 && p.osm && O > p.f) s = -1;
      if (s < 0 && p.passa && U > p.f * .85) s = 1;
      if (s > 0 && hR < .004) s = -1; const h = s < 0 ? hL : hR, q = lado(s, s < 0 ? p.a : p.b, h, r);
      if (!p.passa && s < 0) q.x = Math.min(-.004 - r, q.x + U * .06 * p.a.y); q.x += Math.sin(t * 2 + i) * .0012; q.y += Math.cos(t * 1.7 + i * 1.3) * .0012; d.position.copy(q); d.rotation.set(i, t * .5 + i, 0); d.scale.setScalar(1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; }));
  const rM = K.rotulo(RO ? "membrana semipermeável (só a água passa)" : UF ? "membrana de ultrafiltração (poros de 1 a 100 nm)" : "membrana de nanofiltração (poros de cerca de 1 nm)", 0, y0 + H + .025, 0);
  const rA = K.rotulo(RO ? "água salgada" : UF ? "leite desnatado (alimentação)" : "água dura (alimentação)", -W / 2, y0 + .02, D + .03), rP = K.rotulo(RO ? "água pura" : "permeado", W / 2, y0 + .02, D + .03);
  const rF = K.rotulo(RO ? "pressão maior que a pressão osmótica" : UF ? "pressão baixa (1 a 10 bar)" : "pressão média (5 a 20 bar)", -W / 2, y0 + H + .07, D), rC = K.rotulo(RO ? "fica: salmoura concentrada" : UF ? "fica: proteínas e bactérias" : "fica: a maior parte do cálcio e do magnésio", -W / 2, y0 + .12, D + .03), rS = K.rotulo(RO ? "passa: água quase sem sais" : UF ? "passa: água, lactose e sais" : "passa: água e parte do Na⁺ e do Cl⁻", W / 2, y0 + .12, D + .03);
  const rO = K.rotulo("osmose: a água vai sozinha para o lado mais concentrado", 0, y0 + H + .07, D);
  const so = () => [rM, rA, rP, rF, rC, rS, rO].forEach(r => r.visible = false);
  if (RO) return { titulo: "Osmose reversa: água doce a partir de água salgada", passos: [
    ["A célula e a membrana", "À esquerda, água salgada. À direita, um pouco de água pura. No meio, uma membrana semipermeável: deixa passar as moléculas de água e retém os íons Na⁺ e Cl⁻ (que ficam rodeados de água e são maiores).", 3.5, k => { so(); U = O = 0; nivel(.1, .04); poePis(false, k); rM.visible = k > .2; rA.visible = rP.visible = k > .5; }],
    ["Sem pressão: osmose", "Sozinha, a água atravessa a membrana do lado com menos sal para o lado com mais sal, e o nível da água salgada sobe. Isso é a osmose: o contrário do que se quer.", 5, k => { so(); U = 0; O = ease(k); nivel(.1 + .015 * O, .04 - .015 * O); poePis(false, k); rO.visible = true; }],
    ["Aplicar pressão maior que a osmótica", "Um pistão empurra a água salgada com uma pressão maior que a pressão osmótica (na água do mar, mais de 27 bar). O sentido se inverte: a água é forçada a passar para o lado da água pura.", 6, k => { so(); O = 1 - ease(seg(k, 0, .3)); U = ease(seg(k, .2, 1)) * .75; nivel(.115 - .05 * ease(k), .025 + .065 * ease(k)); poePis(true, k); rF.visible = true; }],
    ["Resultado: água doce e salmoura", "À direita, água quase sem sais (o permeado). À esquerda ficam os íons, numa salmoura cada vez mais concentrada. É assim que funcionam as usinas de dessalinização e os purificadores de água de osmose reversa.", 3.5, k => { so(); O = 0; U = .75; nivel(.065, .09); poePis(true, 0); rC.visible = rS.visible = k > .3; }]
  ] };
  return { titulo: UF ? "Ultrafiltração: concentrar as proteínas do leite" : "Nanofiltração: abrandar a água dura", passos: [
    ["A célula e a membrana", UF ? "À esquerda, leite desnatado: água com lactose, sais, proteínas e, se não for pasteurizado, bactérias. No meio, uma membrana com poros entre 1 e 100 nanômetros." : "À esquerda, água dura: rica em íons Ca²⁺ e Mg²⁺ (que deixam a água 'pesada' e formam crosta nas chaleiras). No meio, uma membrana de nanofiltração.", 3.5, k => { so(); U = O = 0; nivel(.11, 0); poePis(false, k); rM.visible = k > .2; rA.visible = k > .5; }],
    ["Aplicar pressão", UF ? "Uma pressão baixa (de 1 a 10 bar) empurra o líquido. Água, lactose e sais passam pelos poros. As proteínas e as bactérias, grandes demais, ficam." : "Uma pressão média empurra a água. A membrana tem poros de cerca de 1 nanômetro e é carregada: retém muito bem os íons de carga 2 (Ca²⁺, Mg²⁺, SO₄²⁻) e deixa passar parte dos íons de carga 1 (Na⁺, Cl⁻).", 6, k => { so(); U = ease(k) * .8; nivel(.11 - .06 * ease(k), .065 * ease(k)); poePis(true, k); rF.visible = true; }],
    ["Resultado", UF ? "O lado esquerdo virou um concentrado de proteínas, usado para fazer queijos, iogurtes gregos e suplementos. O permeado (soro com lactose) também é aproveitado. A ultrafiltração separa por tamanho, sem aquecer." : "O permeado é uma água abrandada, com pouco cálcio e magnésio. Ao contrário da osmose reversa, a nanofiltração deixa passar parte dos sais de carga 1 e trabalha com pressão menor, gastando menos energia.", 3.5, k => { so(); U = .8; nivel(.05, .065); poePis(true, 0); rC.visible = rS.visible = k > .3; }]
  ] };
};

C.trocaIonica = K => {
  mesa(K, .5, .3); K.peca("suporte", 0, 0, -.07); const X = 0, Z = .02, R = .024, yB = .15, yT = .44, yR = .36, Mx = (geo, mat, x, y, z) => { const o = K.add(new THREE.Mesh(geo, mat)); o.position.set(x, y, z); return o; }, vid = K.M.vidro();
  Mx(new THREE.CylinderGeometry(R, R, yT - yB, 32, 1, true), vid, X, (yT + yB) / 2, Z); Mx(new THREE.CylinderGeometry(R, .003, .03, 32, 1, true), vid, X, yB - .015, Z); Mx(new THREE.CylinderGeometry(.003, .002, .04, 12), vid, X, yB - .05, Z);
  Mx(new THREE.BoxGeometry(.022, .006, .006), new THREE.MeshStandardMaterial({ color: 0x2f6fd6 }), X, yB - .04, Z); Mx(new THREE.BoxGeometry(.012, .012, .07), new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: .7, roughness: .35 }), X, yT - .05, Z - .04);
  const agua = Mx(new THREE.CylinderGeometry(R * .93, R * .93, 1, 24), new THREE.MeshPhysicalMaterial({ color: 0xdcefff, transparent: true, opacity: .4, depthWrite: false }), X, 0, Z); const topo = h => { agua.scale.y = h; agua.position.y = yR + h / 2; agua.visible = h > .002; };
  /* contas de resina: cor muda de âmbar (com Na⁺) para verde-oliva (com Ca²⁺) à medida que a frente desce */
  const NB = 260, contas = new THREE.InstancedMesh(new THREE.SphereGeometry(.0042, 12, 10), new THREE.MeshPhysicalMaterial({ roughness: .25, clearcoat: .6, transmission: .2 }), NB), CB = []; { const o = new THREE.Object3D(); for (let i = 0; i < NB; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * (R - .005), y = yB + .004 + rnd() * (yR - yB - .008); o.position.set(X + Math.cos(a) * r, y, Z + Math.sin(a) * r); o.updateMatrix(); contas.setMatrixAt(i, o.matrix); CB.push((yR - y) / (yR - yB)); } } K.add(contas);
  const cNa = new THREE.Color(0xd99a2b), cCa = new THREE.Color(0x6b7a2a), tmp = new THREE.Color();
  const frente = f => { for (let i = 0; i < NB; i++) { const v = Math.max(0, Math.min(1, (f - CB[i]) * 6 + .5)); contas.setColorAt(i, tmp.copy(cNa).lerp(cCa, v)); } contas.instanceColor.needsUpdate = true; };
  const bqA = K.vaso("bequer", -.13, 0, .06, { s: 1.1 }), bqS = K.vaso("bequer", X, 0, Z, { s: 1 }), jato = K.fluxo([[-.1, .17, .06], [-.05, .44, .03], [X, .4, Z]], { cor: 0xcfe6ff, r: .0024, op: .9, jato: true }), pinga = K.fluxo([[X, yB - .07, Z], [X, .06, Z]], { n: 6, r: .0022, gota: true });
  /* lupa: uma conta ampliada, com Na⁺ (roxo) na superfície trocados por Ca²⁺ (verde): 1 Ca²⁺ entra, 2 Na⁺ saem */
  const lupa = new THREE.Group(); lupa.position.set(-.13, .33, .02); K.add(lupa); const cb = new THREE.Mesh(new THREE.SphereGeometry(.03, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xd99a2b, roughness: .25, clearcoat: .8 })); lupa.add(cb, new THREE.Mesh(new THREE.TorusGeometry(.05, .003, 10, 48), new THREE.MeshStandardMaterial({ color: 0x8a5a2b })));
  const sitios = Array.from({ length: 16 }, () => new V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize()), na = [], ca = [];
  sitios.forEach((s, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.0035, 10, 8), new THREE.MeshBasicMaterial({ color: 0x8e5bd8 })); m.userData = { s: s.clone().multiplyScalar(.033), fora: s.clone().multiplyScalar(.075) }; lupa.add(m); na.push(m); if (i % 2 === 0) { const c = new THREE.Mesh(new THREE.SphereGeometry(.005, 10, 8), new THREE.MeshBasicMaterial({ color: 0x2fae5a })); c.userData = { s: s.clone().multiplyScalar(.034), fora: s.clone().multiplyScalar(.08).add(new V3(0, .01, 0)) }; lupa.add(c); ca.push(c); } });
  const troca = u => { na.forEach((m, i) => m.position.lerpVectors(m.userData.s, m.userData.fora, ease(Math.max(0, Math.min(1, u * 1.5 - i / 16 * .5))))); ca.forEach((m, i) => m.position.lerpVectors(m.userData.fora, m.userData.s, ease(Math.max(0, Math.min(1, u * 1.5 - i / 8 * .5))))); cb.material.color.copy(cNa).lerp(cCa, u); };
  K.anims.push(t => { lupa.rotation.y = t * .3; });
  /* teste da espuma: dois tubos com sabão */
  const t1 = K.vaso("tubo", .12, .012, .08), t2 = K.vaso("tubo", .16, .012, .08), esp = [t1, t2].map((t, j) => { const g = new THREE.Group(); for (let i = 0; i < (j ? 26 : 5); i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.004 + rnd() * .003, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, transparent: true, opacity: .9 })); b.position.set((rnd() - .5) * .012, .055 + rnd() * (j ? .045 : .008), (rnd() - .5) * .012); g.add(b); } g.position.set(j ? .16 : .12, .012, .08); K.add(g); return g; });
  const rR = K.rotulo("resina catiônica carregada com Na⁺", .14, .26, Z), rL = K.rotulo("ampliado: 1 Ca²⁺ entra, 2 Na⁺ saem", -.13, .4, .02), rD = K.rotulo("água dura: Ca²⁺ e Mg²⁺", -.13, .12, .06), rB = K.rotulo("água abrandada: Na⁺ no lugar do Ca²⁺", .12, .05, Z), rE1 = K.rotulo("dura: pouca espuma", .1, .17, .08), rE2 = K.rotulo("abrandada: muita espuma", .19, .2, .08), rG = K.rotulo("salmoura (NaCl concentrado) devolve o Na⁺ à resina", .14, .3, Z);
  const so = () => [rR, rL, rD, rB, rE1, rE2, rG].forEach(r => r.visible = false), espuma = v => { [t1, t2].forEach(t => t.visible = v); esp.forEach(e => e.visible = v); };
  return { titulo: "Troca iônica: abrandar água dura", passos: [
    ["A coluna de resina", "As continhas são uma resina de troca catiônica: cada uma tem na superfície grupos negativos, segurando íons Na⁺. A água dura, no béquer, tem muitos íons Ca²⁺ e Mg²⁺.", 3.5, k => { so(); frente(-.2); troca(0); lupa.visible = false; topo(0); jato.ligar(false); pinga.ligar(false); bqA.camadas([[0, .06, "#dcefff", .4]]); bqS.camadas([]); espuma(false); rR.visible = k > .2; rD.visible = k > .5; }],
    ["Passar a água dura pela resina", "Ao descer pela coluna, os íons Ca²⁺ e Mg²⁺ grudam na resina, que os prefere por terem carga 2+, e os Na⁺ são soltos na água. A faixa de resina já usada (mais escura) vai descendo.", 7, k => { so(); lupa.visible = true; troca(ease(k)); rL.visible = true; topo(.03); jato.ligar(k < .8); pinga.ligar(true); frente(ease(k) * .6); bqA.camadas([[0, .06 * (1 - .7 * ease(k)), "#dcefff", .4]]); bqS.camadas([[0, .045 * ease(k), "#eef7ff", .35]]); }],
    ["Teste da espuma com sabão", "Com sabão, a água dura faz pouca espuma: o cálcio reage com o sabão e forma uma borra. A água que saiu da coluna faz muita espuma.", 4, k => { so(); lupa.visible = false; topo(.01); jato.ligar(false); pinga.ligar(false); frente(.6); bqA.camadas([[0, .018, "#dcefff", .4]]); bqS.camadas([[0, .045, "#eef7ff", .35]]); espuma(true); esp.forEach((e, j) => e.scale.set(1, j ? ease(k) : .5 + .5 * ease(k), 1)); rE1.visible = rE2.visible = k > .3; rB.visible = k > .5; }],
    ["Regenerar a resina com salmoura", "Quando a resina fica cheia de cálcio, passa-se uma solução concentrada de sal. Com tanto Na⁺, a troca se inverte: o cálcio sai e a resina volta a ser usada.", 5, k => { so(); espuma(true); topo(.03); pinga.ligar(true); frente(.6 * (1 - ease(k))); rG.visible = true; }],
    ["Resultado: troca de íons, não remoção de sal", "A água abrandada não ficou sem sais: o cálcio foi trocado por sódio. Para tirar quase todos os íons (água desmineralizada), usa-se uma resina que troca cátions por H⁺ e outra que troca ânions por OH⁻.", 3.5, k => { so(); topo(0); pinga.ligar(false); frente(-.2); espuma(true); esp.forEach(e => e.scale.set(1, 1, 1)); bqS.camadas([[0, .045, "#eef7ff", .35]]); rB.visible = rR.visible = k > .3; }]
  ] };
};

C.eletroforese = K => {
  mesa(K, .36, .3); const y0 = .02, gelY = y0 + .012;
  const cuba = K.add(new THREE.Mesh(new THREE.BoxGeometry(.3, .045, .18), new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, transparent: true, opacity: .2, roughness: .03, depthWrite: false, side: THREE.DoubleSide }))); cuba.position.set(0, y0 + .0225, 0);
  const tampao = K.add(new THREE.Mesh(new THREE.BoxGeometry(.296, .026, .176), new THREE.MeshPhysicalMaterial({ color: 0xcfe9ff, transparent: true, opacity: .25, depthWrite: false }))); tampao.position.set(0, y0 + .013, 0);
  const gelM = new THREE.MeshPhysicalMaterial({ color: 0xf4f1e6, transparent: true, opacity: .75, roughness: .4, emissive: 0x000000 }), gel = K.add(new THREE.Mesh(new THREE.BoxGeometry(.2, .008, .15), gelM)); gel.position.set(0, gelY, 0);
  const LZ = [-.06, -.03, 0, .03, .06], xW = -.085, poços = LZ.map(z => { const m = K.add(new THREE.Mesh(new THREE.BoxGeometry(.004, .005, .012), new THREE.MeshStandardMaterial({ color: 0xb9b3a0, roughness: .8 }))); m.position.set(xW, gelY + .002, z); return m; });
  const fio = (x, c) => { const m = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.0012, .0012, .17, 8), new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: .9, roughness: .2 }))); m.rotation.x = PI / 2; m.position.set(x, y0 + .004, 0); const t = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .012, 16), new THREE.MeshStandardMaterial({ color: c }))); t.position.set(x, y0 + .05, -.06); return t; };
  fio(-.14, 0x222222); fio(.14, 0xd32f2f);
  const fonte = K.add(new THREE.Mesh(new THREE.BoxGeometry(.11, .06, .08), new THREE.MeshStandardMaterial({ color: 0x3b4450, roughness: .5 }))); fonte.position.set(.2, .03, -.14);
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 96; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const tela = K.add(new THREE.Mesh(new THREE.PlaneGeometry(.06, .0225), new THREE.MeshBasicMaterial({ map: tx }))); tela.position.set(.2, .04, -.0998);
  const visor = v => { const g = cv.getContext("2d"); g.fillStyle = v ? "#0e2a12" : "#111"; g.fillRect(0, 0, 256, 96); if (v) { g.fillStyle = "#4cff6a"; g.font = "700 64px monospace"; g.fillText("100 V", 28, 70); } tx.needsUpdate = true; };
  const cabo = (a, c) => K.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a.map(p => new V3(...p))), 30, .0018, 8), new THREE.MeshStandardMaterial({ color: c })));
  cabo([[-.14, y0 + .056, -.06], [-.12, .09, -.09], [.165, .05, -.13]], 0x222222); cabo([[.14, y0 + .056, -.06], [.12, .09, -.09], [.235, .05, -.13]], 0xd32f2f);
  /* bolhas nos eletrodos (eletrólise da água do tampão) */
  const bolhas = []; for (let i = 0; i < 40; i++) { const b = K.add(new THREE.Mesh(new THREE.SphereGeometry(.0014, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .8 }))); b.userData = { x: (i % 2 ? -.14 : .14) + (rnd() - .5) * .004, z: (rnd() - .5) * .16, f: rnd() }; bolhas.push(b); }
  K.anims.push(t => bolhas.forEach(b => { b.visible = !!K.S.ligado; const u = (t * .5 + b.userData.f) % 1; b.position.set(b.userData.x, y0 + .004 + u * .022, b.userData.z); }));
  /* amostras: corante de corrida (azul) e bandas de DNA, reveladas no fim */
  const AMOS = [["padrão", [.18, .32, .48, .66, .84]], ["cena", [.32, .66]], ["suspeito 1", [.25, .48]], ["suspeito 2", [.32, .66]], ["suspeito 3", [.48, .84]]];
  const corante = LZ.map(z => { const m = K.add(new THREE.Mesh(new THREE.BoxGeometry(.004, .0035, .011), new THREE.MeshStandardMaterial({ color: 0x3949ab, transparent: true, opacity: .85 }))); m.position.set(xW, gelY + .003, z); return m; });
  const bandas = AMOS.map(([, fs], j) => fs.map(f => { const m = K.add(new THREE.Mesh(new THREE.BoxGeometry(.0028, .002, .011), new THREE.MeshStandardMaterial({ color: 0x333, emissive: 0xff8a1a, emissiveIntensity: 0, transparent: true, opacity: 0 }))); m.userData.f = f; m.position.set(xW, gelY + .0042, LZ[j]); return m; }));
  const corre = (u, luz) => { corante.forEach(c => { c.position.x = xW + u * .17; c.visible = u < .98; }); bandas.forEach(l => l.forEach(m => { m.position.x = xW + u * m.userData.f * .175; m.material.opacity = luz; m.material.emissiveIntensity = luz * 1.6; })); gelM.color.set(luz > .5 ? 0x2a2140 : 0xf4f1e6); gelM.emissive.set(luz > .5 ? 0x14102a : 0x000000); };
  const pip = new THREE.Group(); { const c = new THREE.Mesh(new THREE.CylinderGeometry(.006, .005, .07, 16), new THREE.MeshStandardMaterial({ color: 0xe9eef2, roughness: .4 })), p = new THREE.Mesh(new THREE.ConeGeometry(.0028, .03, 12), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .6 })); c.position.y = .05; p.rotation.x = PI; p.position.y = .002; pip.add(c, p); } K.add(pip);
  const enche = n => corante.forEach((c, i) => { c.scale.set(1, i < n ? 1 : .01, 1); c.visible = i < n; });
  const rG = K.rotulo("gel de agarose com poços", -.02, .07, .07), rN = K.rotulo("polo − (preto)", -.14, .1, -.07), rP = K.rotulo("polo + (vermelho)", .12, .1, -.07), rD = K.rotulo("DNA tem carga negativa: vai para o polo +", .02, .1, .07), rM = K.rotulo("fragmentos menores andam mais", .07, .06, .08), rC = K.rotulo("a cena tem as mesmas bandas do suspeito 2", .02, .15, .02);
  const nomes = AMOS.map(([n], j) => K.rotulo(n, xW - .05, gelY + .008, LZ[j], { h: .026 }));
  const so = () => [rG, rN, rP, rD, rM, rC, ...nomes].forEach(r => r.visible = false);
  return { titulo: "Eletroforese em gel: comparar amostras de DNA", passos: [
    ["A cuba de eletroforese", "Um gel de agarose fica mergulhado num tampão que conduz corrente. Numa ponta, poços para as amostras. Os fios dos dois lados são os eletrodos, ligados à fonte.", 3.5, k => { so(); K.S.ligado = false; visor(false); pip.visible = false; enche(0); corre(0, 0); rG.visible = k > .2; rN.visible = rP.visible = k > .5; }],
    ["Aplicar as amostras nos poços", "Com uma micropipeta, coloca-se em cada poço um pouco de DNA misturado com um corante azul, que deixa ver a corrida. No primeiro poço vai um padrão de tamanhos conhecidos.", 6, k => { so(); K.S.ligado = false; visor(false); const n = Math.min(5, Math.floor(k * 5.5)), j = Math.min(4, Math.floor(k * 5)), f = (k * 5) % 1; pip.visible = k < .98; pip.position.set(xW, gelY + .004 + .03 * Math.abs(Math.cos(f * PI)), LZ[j]); enche(n); corre(0, 0); nomes.forEach((r, i) => r.visible = i < n); }],
    ["Ligar a fonte", "Com a corrente ligada, saem bolhas nos eletrodos (a água do tampão sofre eletrólise). O DNA tem carga negativa por causa dos grupos fosfato e começa a ir para o polo positivo.", 3, k => { so(); pip.visible = false; enche(5); K.S.ligado = true; visor(true); corre(.05 * ease(k), 0); rD.visible = true; rN.visible = rP.visible = true; nomes.forEach(r => r.visible = true); }],
    ["A corrida", "O gel funciona como uma peneira de fios: os fragmentos pequenos passam mais fácil e andam mais; os grandes ficam para trás. O corante azul mostra até onde a corrida já foi.", 8, k => { so(); enche(5); K.S.ligado = true; visor(true); corre(.05 + .93 * ease(k), 0); rM.visible = k > .4; nomes.forEach(r => r.visible = true); }],
    ["Revelar as bandas", "Desligada a fonte, o gel recebe um corante que se liga ao DNA e brilha sob luz azul ou UV. Aparecem as bandas: cada uma é um conjunto de fragmentos do mesmo tamanho.", 4, k => { so(); enche(5); K.S.ligado = false; visor(false); corre(.98, ease(k)); nomes.forEach(r => r.visible = true); }],
    ["Resultado: comparar o padrão de bandas", "A amostra da cena tem bandas nas mesmas posições que a do suspeito 2. Na perícia real, compara-se muitas regiões do DNA, e o resultado é uma probabilidade, sempre analisada com outras provas.", 4, k => { so(); enche(5); K.S.ligado = false; visor(false); corre(.98, 1); nomes.forEach(r => r.visible = true); rC.visible = rM.visible = k > .3; }]
  ] };
};

/* ---------- processos novos, bloco A: liofilização, CO₂ supercrítico, eletrostática, correntes de Foucault ---------- */
const metal = (c, r = .32) => new THREE.MeshStandardMaterial({ color: c, metalness: .85, roughness: r });
const vidroG = (c = 0xe8f6ff, o = .16) => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: o, roughness: .03, depthWrite: false, side: THREE.DoubleSide });
/* painel com texto ou desenho (visor de equipamento), redesenhado só quando muda */
function painel(K, w, h, x, y, z, { ry = 0, rx = 0, tela = false } = {}){
  const c = document.createElement("canvas"); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext("2d"), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = tela ? K.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false, toneMapped: false }))) : K.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })));
  if (tela) { m.scale.set(w, h, 1); m.renderOrder = 9; } else m.rotation.set(rx, ry, 0); m.position.set(x, y, z); let ult = "";
  m.desenhar = (chave, f) => { if (chave === ult) return; ult = chave; g.clearRect(0, 0, c.width, c.height); f(g, c.width, c.height); t.needsUpdate = true; };
  m.texto = (linhas, { fundo = "#0d2a22", cor = "#7dffb0" } = {}) => m.desenhar(linhas.join("|"), (g, W, H) => { g.fillStyle = fundo; g.fillRect(0, 0, W, H); g.fillStyle = cor; const fs = Math.min(H / (linhas.length + .6), 64); g.font = `700 ${fs}px ui-monospace, monospace`; g.textBaseline = "middle"; linhas.forEach((l, i) => g.fillText(l, 22, (i + .8) * H / (linhas.length + .6))); });
  return m;
}
const corEntre = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
/* marcador invisível: amplia o enquadramento da câmera até a altura y */
const alturaVista = (K, y, x = 0) => { const m = K.add(new THREE.Mesh(new THREE.BoxGeometry(.002, .002, .002), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))); m.position.set(x, y, 0); };

C.liofilizacao = K => {
  mesa(K, .52, .3);
  const base = K.add(new THREE.Mesh(new THREE.BoxGeometry(.2, .05, .16), metal(0xc9ced3, .4))); base.position.set(-.09, .025, 0);
  const sino = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .13, 48, 1, true), vidroG(0xe2f2fb, .26)));
  [[-.05, -.04], [.05, -.04], [-.05, .04], [.05, .04]].forEach(([dx, dz]) => { const h = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.0025, .0025, .085, 10), metal(0x9aa1a8))); h.position.set(-.09 + dx, .0925, dz); }); sino.position.set(-.09, .115, 0);
  const tampa = K.add(new THREE.Mesh(new THREE.SphereGeometry(.075, 40, 16, 0, PI * 2, 0, PI / 2), vidroG(0xe2f2fb, .26))); tampa.position.set(-.09, .18, 0);
  const anel = K.add(new THREE.Mesh(new THREE.TorusGeometry(.075, .003, 8, 48), metal(0x9aa1a8))); anel.rotation.x = PI / 2; anel.position.set(-.09, .051, 0);
  const prat = [.075, .125].map(y => { const p = K.add(new THREE.Mesh(new THREE.BoxGeometry(.12, .004, .1), metal(0xb8bec4, .3))); p.position.set(-.09, y, 0); p.material = p.material.clone(); return p; });
  const n = 20, fat = new THREE.InstancedMesh(new THREE.CylinderGeometry(.011, .011, .004, 22), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55 }), n), d = new THREE.Object3D(), F = [];
  for (let i = 0; i < n; i++) { const pr = i < 10 ? 0 : 1, j = i % 10, x = -.09 + ((j % 5) - 2) * .023, z = j < 5 ? -.02 : .02; F.push(new V3(x, (pr ? .125 : .075) + .0045, z)); }
  K.add(fat); const corF = c => { for (let i = 0; i < n; i++) fat.setColorAt(i, new THREE.Color(c).offsetHSL(0, 0, (i % 3) * .02)); fat.instanceColor.needsUpdate = true; };
  const esc = s => { for (let i = 0; i < n; i++) { d.position.copy(F[i]); d.scale.set(s, s * (s < 1 ? .8 : 1), s); d.updateMatrix(); fat.setMatrixAt(i, d.matrix); } fat.instanceMatrix.needsUpdate = true; };
  const geada = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.0016, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .2 }), 120); { for (let i = 0; i < 120; i++) { const f = F[i % n]; d.position.set(f.x + (rnd() - .5) * .018, f.y + .003, f.z + (rnd() - .5) * .018); d.scale.setScalar(.6 + rnd()); d.updateMatrix(); geada.setMatrixAt(i, d.matrix); } } K.add(geada);
  const cond = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .13, 40, 1, true), vidroG(0xdff1ff, .22))); cond.position.set(.12, .085, 0);
  const condB = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .02, 40), metal(0x8d959d))); condB.position.set(.12, .01, 0);
  const serp = K.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(60)].map((_, i) => new V3(.12 + Math.cos(i * .6) * .03, .03 + i * .0017, Math.sin(i * .6) * .03))), 200, .003, 8), metal(0xb8c4cc, .25)));
  const gelo = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .11, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: .35, transparent: true, opacity: 0, side: THREE.DoubleSide }))); gelo.position.set(.12, .087, 0);
  const cano = [[-.03, .16, 0], [.02, .2, 0], [.09, .2, 0], [.12, .155, 0]]; K.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cano.map(p => new V3(...p))), 40, .007, 12), vidroG(0xe8f6ff, .25)));
  const bomba = K.add(new THREE.Mesh(new THREE.BoxGeometry(.07, .05, .06), new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: .5 }))); bomba.position.set(.2, .025, -.06);
  K.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(.15, .03, -.02), new V3(.17, .05, -.05), new V3(.19, .05, -.06)]), 20, .004, 8), new THREE.MeshStandardMaterial({ color: 0x333 })));
  const vap = K.fluxo([[-.09, .1, 0], [-.07, .17, 0], [-.02, .17, 0], [.04, .2, 0], [.1, .2, 0], [.12, .14, 0], [.12 + .025, .09, .02]], { n: 36, cor: 0xffffff, r: .0021, vel: .45, op: .55 });
  const visor = painel(K, .14, .034, -.09, .026, .081);
  const brilhoP = v => prat.forEach(p => { p.material.emissive.set(0xff5a1a); p.material.emissiveIntensity = v; });
  const rC = K.rotulo("câmara sob vácuo", -.09, .27, 0), rG = K.rotulo("gelo → vapor (sublimação)", -.2, .14, 0), rD = K.rotulo("condensador a −50 °C: vapor → gelo", .14, .25, 0), rM = K.rotulo("morango seco: leve e poroso", -.09, .02, .12), rA = K.rotulo("a água ficou aqui, como gelo", .17, .02, .08);
  const so = () => [rC, rG, rD, rM, rA].forEach(r => r.visible = false);
  const est = ({ cor, s = 1, geo = 0, g = 0, P, T, br = 0, v = false }) => { corF(cor); esc(s); geada.visible = geo > 0; geada.material.opacity = geo; geada.material.transparent = true; gelo.material.opacity = g * .85; brilhoP(br); vap.ligar(v); visor.texto([`${T} · ${P}`]); };
  return { titulo: "Liofilização: tirar a água sem ferver", passos: [
    ["Congelar o alimento", "As fatias de morango são congeladas rapidamente, a cerca de −40 °C. A água que está dentro delas vira gelo, em cristais pequenos.", 4, k => { so(); est({ cor: corEntre(0xd8232f, 0xe7a3aa, ease(k)), geo: ease(k), P: "1 atm", T: `${Math.round(lerp(20, -40, ease(k)))} °C` }); }],
    ["Fazer vácuo na câmara", "A bomba tira o ar da câmara. A pressão cai muito abaixo de 611 Pa (cerca de 0,006 atm), o ponto triplo da água. Nessa pressão a água não consegue ficar líquida: o gelo só pode virar vapor.", 4, k => { so(); est({ cor: 0xe7a3aa, geo: 1, P: k < .5 ? "0,3 atm" : "20 Pa", T: "−40 °C" }); rC.visible = k > .3; }],
    ["Sublimação: o gelo vira vapor", "A prateleira aquece só um pouco, para dar a energia da sublimação sem derreter o gelo. O vapor vai para o condensador gelado (cerca de −50 °C) e lá vira gelo de novo (deposição).", 7, k => { so(); est({ cor: corEntre(0xe7a3aa, 0xc94a5c, ease(k)), geo: 1 - ease(k), g: ease(k) * .8, br: .35, v: true, P: "20 Pa", T: "−20 °C" }); rG.visible = rD.visible = true; }],
    ["Secagem final", "Uma secagem leve, com a prateleira um pouco mais quente (de 20 a 30 °C), tira a água presa na estrutura do alimento. Sobra de 1 a 4% de água.", 4, k => { so(); est({ cor: 0xc94a5c, s: lerp(1, .93, ease(k)), g: .8 + .2 * ease(k), br: .55, v: k < .7, P: "10 Pa", T: "25 °C" }); rD.visible = true; }],
    ["Resultado: alimento seco e leve", "O morango fica leve, crocante e poroso, com forma e cor quase iguais às de antes. A água está no condensador, como gelo. Como nada ferveu, aroma e vitaminas se conservam bem melhor do que na secagem com calor.", 4, k => { so(); est({ cor: 0xc94a5c, s: .93, g: 1, P: "1 atm", T: "20 °C" }); rM.visible = rA.visible = true; }]
  ] };
};

C.supercritico = K => {
  mesa(K, .6, .3);
  const cil = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .22, 32), new THREE.MeshStandardMaterial({ color: 0x5d6b74, roughness: .45, metalness: .4 }))); cil.position.set(-.25, .11, -.03);
  const ogiva = K.add(new THREE.Mesh(new THREE.SphereGeometry(.026, 24, 12, 0, PI * 2, 0, PI / 2), cil.material)); ogiva.position.set(-.25, .22, -.03);
  const bomba = K.add(new THREE.Mesh(new THREE.BoxGeometry(.08, .07, .07), new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: .5 }))); bomba.position.set(-.15, .035, 0);
  const pist = [-.17, -.13].map(x => { const p = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .04, 16), metal(0xd0d4d8))); p.position.set(x, .09, 0); return p; });
  const ext = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .2, 40, 1, true), vidroG(0xe9f2f6, .2))); ext.position.set(-.02, .13, 0);
  [.03, .23].forEach(y => { const t = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.046, .046, .02, 40), metal(0x9aa1a8))); t.position.set(-.02, y, 0); });
  const nb = 90, gr = new THREE.InstancedMesh((() => { const g = new THREE.SphereGeometry(.006, 12, 8); g.scale(1.25, .7, 1); return g; })(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55 }), nb), d = new THREE.Object3D(), B = [];
  for (let i = 0; i < nb; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .032; B.push(new V3(-.02 + Math.cos(a) * r, .05 + rnd() * .12, Math.sin(a) * r)); d.position.copy(B[i]); d.rotation.set(rnd() * 6, rnd() * 6, 0); d.updateMatrix(); gr.setMatrixAt(i, d.matrix); } K.add(gr);
  const corGr = c => { for (let i = 0; i < nb; i++) gr.setColorAt(i, new THREE.Color(c).offsetHSL(0, 0, (i % 4 - 1.5) * .025)); gr.instanceColor.needsUpdate = true; };
  const sep = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.033, .033, .13, 36, 1, true), vidroG(0xeef6fa, .22))); sep.position.set(.13, .085, 0);
  [.02, .15].forEach(y => { const t = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.038, .038, .014, 36), metal(0x9aa1a8))); t.position.set(.13, y, 0); });
  const po = K.add(new THREE.Mesh(new THREE.ConeGeometry(.03, .03, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 }))); po.position.set(.13, .028, 0);
  const valv = K.add(new THREE.Mesh(new THREE.BoxGeometry(.02, .02, .02), new THREE.MeshStandardMaterial({ color: 0xd23c3c, roughness: .4 }))); valv.position.set(.06, .22, 0);
  const linha = (pts, c = 0x8d959d) => K.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), 40, .0045, 8), metal(c, .3)));
  linha([[-.25, .2, -.03], [-.2, .1, -.01], [-.15, .075, 0]]); linha([[-.11, .05, 0], [-.07, .02, 0], [-.02, .02, 0]]); linha([[-.02, .24, 0], [.02, .26, 0], [.06, .22, 0], [.1, .2, 0], [.13, .16, 0]]); linha([[.13, .155, 0], [.16, .2, -.05], [0, .28, -.08], [-.15, .2, -.05], [-.15, .075, -.02]]);
  const fIda = K.fluxo([[-.11, .05, 0], [-.04, .02, 0], [-.02, .06, 0], [-.02, .22, 0], [.02, .26, 0], [.1, .2, 0], [.13, .13, 0]], { n: 34, cor: 0x9fd8ff, r: .0024, vel: .4, op: .6 });
  const fVolta = K.fluxo([[.13, .16, 0], [.16, .2, -.05], [0, .28, -.08], [-.15, .2, -.05], [-.15, .08, -.02]], { n: 26, cor: 0xcfe7f5, r: .0019, vel: .35, op: .45 });
  const nc = 50, caf = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.0018, 0), new THREE.MeshBasicMaterial({ color: 0xfffbe6 }), nc), CP = [...Array(nc)].map((_, i) => ({ de: B[(i * 7) % nb], f: i / nc })); K.add(caf);
  const caminho = new THREE.CatmullRomCurve3([new V3(-.02, .22, 0), new V3(.02, .26, 0), new V3(.1, .2, 0), new V3(.13, .1, 0), new V3(.13, .045, 0)]);
  let modoC = 0; K.anims.push(t => { caf.visible = modoC > 0; if (!modoC) return; for (let i = 0; i < nc; i++) { const p = CP[i], u = (p.f + t * .22) % 1; let q; if (modoC === 1) q = u < .45 ? p.de.clone().lerp(new V3(-.02, .22, 0), u / .45) : caminho.getPointAt(Math.min(1, (u - .45) / .55 * .6)); else q = u < .3 ? p.de.clone().lerp(new V3(-.02, .22, 0), u / .3) : caminho.getPointAt((u - .3) / .7); d.position.copy(q); d.rotation.set(t + i, i, 0); d.scale.setScalar(1); d.updateMatrix(); caf.setMatrixAt(i, d.matrix); } caf.instanceMatrix.needsUpdate = true; });
  const visor = painel(K, .07, .03, -.15, .045, .0352);
  const diag = painel(K, .26, .18, .12, .31, -.12, { tela: true });
  const desenhaDiag = (fase) => diag.desenhar("d" + fase, (g, W, H) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); const x0 = 60, y0 = H - 46, X = v => x0 + v * (W - 90), Y = v => y0 - v * (H - 90);
    g.fillStyle = "rgba(47,111,214,.16)"; g.fillRect(X(.55), Y(1), X(1) - X(.55), Y(.55) - Y(1)); g.strokeStyle = "#0b2e4a"; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, Y(1.05)); g.lineTo(x0, y0); g.lineTo(X(1.04), y0); g.stroke();
    g.lineWidth = 5; g.strokeStyle = "#555"; g.beginPath(); g.moveTo(X(.05), Y(.05)); g.quadraticCurveTo(X(.25), Y(.18), X(.3), Y(.3)); g.stroke(); g.beginPath(); g.moveTo(X(.3), Y(.3)); g.lineTo(X(.27), Y(1)); g.stroke(); g.beginPath(); g.moveTo(X(.3), Y(.3)); g.quadraticCurveTo(X(.45), Y(.38), X(.55), Y(.55)); g.stroke();
    g.fillStyle = "#d23c3c"; g.beginPath(); g.arc(X(.55), Y(.55), 9, 0, 7); g.fill(); g.fillStyle = "#0b2e4a"; g.font = "700 26px system-ui"; g.fillText("ponto crítico", X(.57), Y(.52)); g.fillText("31 °C · 74 bar", X(.57), Y(.45));
    g.font = "800 28px system-ui"; g.fillStyle = "#2f6fd6"; g.fillText("supercrítico", X(.68), Y(.85)); g.fillStyle = "#555"; g.fillText("sólido", X(.06), Y(.7)); g.fillText("líquido", X(.33), Y(.75)); g.fillText("gás", X(.7), Y(.2));
    g.font = "700 24px system-ui"; g.fillStyle = "#0b2e4a"; g.fillText("temperatura →", X(.6), y0 + 34); g.save(); g.translate(26, Y(.35)); g.rotate(-PI / 2); g.fillText("pressão →", 0, 0); g.restore();
    const [px, py] = fase === "sc" ? [.8, .82] : [.72, .12]; g.fillStyle = "#ff7a1a"; g.beginPath(); g.arc(X(px), Y(py), 15, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 4; g.stroke(); g.font = "800 26px system-ui"; g.fillStyle = "#ff7a1a"; g.fillText("CO₂", X(px) - 28, Y(py) + 44); });
  const rE = K.rotulo("vaso extrator (em corte)", -.07, .25, .06), rS = K.rotulo("separador: pressão baixa", .13, .2, .05), rCf = K.rotulo("cafeína em pó", .13, .0, .07), rD = K.rotulo("café descafeinado", -.02, .0, .07), rCO = K.rotulo("CO₂ volta a ser gás e é reaproveitado", 0, .32, -.08);
  const so = () => [rE, rS, rCf, rD, rCO].forEach(r => r.visible = false);
  const est = ({ c = 0x9fae6a, ida = false, volta = false, modo = 0, p = 0, fase = "gas", P, T, bomb = false }) => { corGr(c); fIda.ligar(ida); fVolta.ligar(volta); modoC = modo; po.scale.set(Math.max(.01, p), Math.max(.01, p), Math.max(.01, p)); po.visible = p > .02; po.position.y = .027 + .015 * p; desenhaDiag(fase); visor.texto([P, T]); S.bomb = bomb; };
  const S = { bomb: false }; K.anims.push(t => pist.forEach((p, i) => { p.position.y = .09 + (S.bomb ? Math.sin(t * 9 + i * PI) * .008 : 0); }));
  return { titulo: "Extração com CO₂ supercrítico: descafeinar o café", passos: [
    ["Carregar o café verde", "Os grãos de café verde (ainda crus) são umedecidos com água, o que ajuda a cafeína a sair, e vão para o vaso extrator, um cilindro de aço que aguenta pressões muito altas.", 4, k => { so(); est({ P: "1 bar", T: "25 °C" }); rE.visible = k > .3; }],
    ["Levar o CO₂ ao estado supercrítico", "A bomba comprime o CO₂ e um trocador de calor o aquece. Acima de 31 °C e 74 bar (o ponto crítico) o CO₂ já não é gás nem líquido: é um fluido supercrítico, que se espalha como um gás e dissolve como um líquido.", 5, k => { so(); est({ fase: k > .5 ? "sc" : "gas", P: k > .5 ? "250 bar" : "60 bar", T: k > .5 ? "80 °C" : "30 °C", bomb: true }); }],
    ["O CO₂ dissolve a cafeína", "O fluido atravessa os grãos e dissolve a cafeína, que sai junto com ele. O sabor do café fica quase todo nos grãos, porque a cafeína é muito mais solúvel no CO₂ supercrítico úmido do que os compostos do aroma.", 7, k => { so(); est({ c: corEntre(0x9fae6a, 0xa9b27a, ease(k)), ida: true, modo: 1, p: .15 * ease(k), fase: "sc", P: "250 bar", T: "80 °C", bomb: true }); rE.visible = true; }],
    ["Baixar a pressão no separador", "Ao passar pela válvula, a pressão cai: o CO₂ volta a ser gás e perde o poder de dissolver. A cafeína se deposita no fundo como um pó branco. O gás é comprimido de novo e reaproveitado.", 6, k => { so(); est({ c: 0xa9b27a, ida: true, volta: true, modo: 2, p: .15 + .85 * ease(k), fase: k > .3 ? "gas" : "sc", P: "50 bar", T: "40 °C", bomb: true }); rS.visible = rCO.visible = true; }],
    ["Resultado: café sem cafeína e sem solvente", "Cerca de 97% da cafeína sai do grão. Não sobra resto de solvente, porque o CO₂ simplesmente vira gás. A cafeína recuperada vai para refrigerantes e remédios, e o café segue para a torra.", 4, k => { so(); est({ c: 0xa9b27a, p: 1, P: "1 bar", T: "25 °C" }); rCf.visible = rD.visible = true; }]
  ] };
};

C.eletrostatica = K => {
  mesa(K, .62, .34); const R = .055, cx = 0, cy = .125; alturaVista(K, .36);
  const tambor = K.add(new THREE.Group()); tambor.position.set(cx, cy, 0);
  const cilT = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .15, 56), metal(0xc9ced3, .25)); cilT.rotation.x = PI / 2; tambor.add(cilT);
  for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.002, .004, .152), metal(0x8d959d)); const a = i * PI / 6; r.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); r.rotation.z = a; tambor.add(r); }
  [-1, 1].forEach(s => { const e = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .2, 12), metal(0x5d6670))); e.rotation.x = PI / 2; e.position.set(cx, cy, s * .085); });
  const coroa = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.0012, .0012, .16, 8), new THREE.MeshStandardMaterial({ color: 0x9fc8ff, emissive: 0x3d7bff, emissiveIntensity: 0 }))); coroa.rotation.x = PI / 2; coroa.position.set(cx + .085, cy + .04, 0);
  const halo = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .16, 16), new THREE.MeshBasicMaterial({ color: 0x6fa8ff, transparent: true, opacity: 0, depthWrite: false }))); halo.rotation.x = PI / 2; halo.position.copy(coroa.position);
  const eletr = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .16, 24), metal(0xa9b0b7))); eletr.rotation.x = PI / 2; eletr.position.set(cx + .1, cy - .01, 0);
  const funil = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .012, .06, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xd9dde1, metalness: .6, roughness: .4, side: THREE.DoubleSide }))); funil.position.set(cx - .03, cy + .12, 0);
  const esc = K.add(new THREE.Mesh(new THREE.BoxGeometry(.02, .008, .15), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: .9 }))); esc.position.set(cx - .062, cy - .025, 0); esc.rotation.z = .5;
  const caixa = (x, w, c) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c, roughness: .6 }); [[w, .004, .14, 0, .002, 0], [.004, .035, .14, -w / 2, .0175, 0], [.004, .035, .14, w / 2, .0175, 0], [w, .035, .004, 0, .0175, -.07], [w, .035, .004, 0, .0175, .07]].forEach(([a, b, c2, x2, y2, z2]) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c2), m); o.position.set(x2, y2, z2); g.add(o); }); g.position.x = x; K.add(g); };
  caixa(-.08, .09, 0x3a4350); caixa(.03, .05, 0x8d959d); caixa(.15, .1, 0xc8703a);
  const nCu = 70, nPv = 60, ang = u => lerp(1.9, -3.0, u);
  const gerar = (cobre) => i => { const p = { f: rnd(), z: (rnd() - .5) * .12, h: (rnd() - .5) * .006, s: cobre ? .0042 : .0055, rot: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6), pilha: new V3(cobre ? .15 + (rnd() - .5) * .08 : -.08 + (rnd() - .5) * .075, .005 + rnd() * .012, (rnd() - .5) * .12), funil: new V3(cx - .03 + (rnd() - .5) * .05, cy + .11 + rnd() * .03, (rnd() - .5) * .05) }; p.pos = p.funil; return p; };
  const cu = K.lote("cobre", nCu, gerar(true)), pv = K.lote("pvc", nPv, gerar(false));
  const naSup = (a, p) => new V3(cx + Math.cos(a) * (R + .004 + p.h), cy + Math.sin(a) * (R + .004 + p.h), p.z);
  const traj = (p, u, cobre) => { if (u < .12) return new V3(cx - .03, cy + .09, p.z * .4).lerp(naSup(1.9, p), u / .12);
    const v = (u - .12) / .88, a = ang(Math.min(v, cobre ? .42 : .9)); if (cobre && v > .42) { const w = (v - .42) / .58, a0 = ang(.42), p0 = naSup(a0, p); return new V3(p0.x + w * (.11 + p.f * .05), Math.max(.006, p0.y + w * .02 - w * w * .2), p.z); }
    if (!cobre && v > .9) { const w = (v - .9) / .1, p0 = naSup(ang(.9), p); return new V3(p0.x - w * .025, Math.max(.006, p0.y - w * .13), p.z); } return naSup(a, p); };
  let modo = "funil"; const S = { gira: false };
  const pos = (lote, cobre) => lote.mover((i, p) => { if (modo === "funil") return { pos: p.funil }; if (modo === "fim") return { pos: p.pilha }; const u = (p.f + S.t * .16) % 1; return { pos: traj(p, u, cobre) }; });
  const ions = K.fluxo([[cx + .085, cy + .04, 0], [cx + .07, cy + .045, 0], [cx + .055, cy + .04, 0]], { n: 24, cor: 0x7fb0ff, r: .0012, vel: 1.2, op: .7 });
  K.anims.push(t => { S.t = t; if (S.gira) tambor.rotation.z = -t * 1.2; halo.material.opacity = S.coroa ? .18 + Math.sin(t * 30) * .05 : 0; coroa.material.emissiveIntensity = S.coroa ? 2 : 0; if (modo === "roda") { pos(cu, true); pos(pv, false); } });
  const rT = K.rotulo("tambor de metal aterrado (gira)", cx - .02, cy + .1, .1), rCo = K.rotulo("fio de alta tensão: efeito corona", cx + .13, cy + .09, 0), rCu = K.rotulo("cobre: conduz, perde a carga e é lançado", .17, .1, .08), rP = K.rotulo("PVC: isolante, gruda no tambor", -.12, .1, .08), rR = K.rotulo("escova raspa o PVC", -.12, cy - .02, -.08);
  const so = () => [rT, rCo, rCu, rP, rR].forEach(r => r.visible = false);
  const est = (m, gira, cor) => { modo = m; S.gira = gira; S.coroa = cor; ions.ligar(cor); if (m !== "roda") { pos(cu, true); pos(pv, false); } };
  return { titulo: "Separação eletrostática: cobre e PVC dos fios", passos: [
    ["Triturar os fios e alimentar a máquina", "Os fios velhos são moídos em grãos de poucos milímetros, para soltar o cobre da capa de PVC. A mistura seca vai para o funil, sobre um tambor de metal ligado à terra.", 4, k => { so(); est("funil", false, false); rT.visible = k > .3; }],
    ["Ligar a alta tensão: efeito corona", "Um fio fino, com dezenas de milhares de volts, ioniza o ar em volta (efeito corona). Os íons caem sobre os grãos e deixam todos eletricamente carregados.", 4, k => { so(); est("funil", true, k > .2); rT.visible = rCo.visible = true; }],
    ["Condutores e isolantes se separam", "O cobre conduz eletricidade: encosta no tambor aterrado, perde a carga logo e é lançado para fora pelo giro. O PVC é isolante: segura a carga e fica grudado no tambor (por atração elétrica) até a escova raspar.", 9, k => { so(); est("roda", true, true); rCu.visible = rP.visible = rR.visible = true; }],
    ["Resultado: cobre de um lado, PVC do outro", "Sem água e sem produtos químicos, o cobre é recuperado para virar fio de novo e o plástico vai para a reciclagem. A mesma ideia separa minerais condutores (como rutilo e ilmenita) dos não condutores (como zircão).", 4, k => { so(); est("fim", false, false); rCu.visible = rP.visible = true; }]
  ] };
};

C.foucault = K => {
  mesa(K, .6, .3); const yB = .08, x0 = -.24, x1 = .12, RR = .028;
  const tb = document.createElement("canvas"); tb.width = 256; tb.height = 32; { const g = tb.getContext("2d"); g.fillStyle = "#2b2e33"; g.fillRect(0, 0, 256, 32); g.fillStyle = "#3d4249"; for (let x = 0; x < 256; x += 16) g.fillRect(x, 0, 6, 32); }
  const tx = new THREE.CanvasTexture(tb); tx.wrapS = THREE.RepeatWrapping; tx.repeat.set(10, 1);
  const esteira = K.add(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, .006, .11), new THREE.MeshStandardMaterial({ map: tx, roughness: .8 }))); esteira.position.set((x0 + x1) / 2, yB, 0);
  const rolo = K.add(new THREE.Mesh(new THREE.CylinderGeometry(RR - .004, RR - .004, .11, 32), metal(0x8d959d))); rolo.rotation.x = PI / 2; rolo.position.set(x0, yB - RR + .003, 0);
  const casca = K.add(new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, .115, 40, 1, true), vidroG(0xdde7ee, .25))); casca.rotation.x = PI / 2; casca.position.set(x1, yB - RR + .003, 0);
  const rotor = K.add(new THREE.Group()); rotor.position.copy(casca.position);
  for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(RR - .006, RR - .006, .1, 8, 1, false, i * PI / 4, PI / 4), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xd23c3c : 0x2f6fd6, roughness: .4 })); s.rotation.x = PI / 2; rotor.add(s); }
  [[x0 + .02, .06], [x1 - .03, .06]].forEach(([x]) => [-1, 1].forEach(s => { const p = K.add(new THREE.Mesh(new THREE.BoxGeometry(.012, yB, .006), metal(0x5d6670))); p.position.set(x, yB / 2 - .01, s * .06); }));
  const ima = K.add(new THREE.Mesh(new THREE.BoxGeometry(.08, .03, .09), new THREE.MeshStandardMaterial({ color: 0xd3302a, roughness: .45 }))); ima.position.set(-.12, .2, 0);
  [-1, 1].forEach(s => { const h = K.add(new THREE.Mesh(new THREE.BoxGeometry(.006, .21, .006), metal(0x5d6670))); h.position.set(-.12, .105, s * .06); }); { const t = K.add(new THREE.Mesh(new THREE.BoxGeometry(.006, .006, .126), metal(0x5d6670))); t.position.set(-.12, .21, 0); }
  const lam = K.add(new THREE.Mesh(new THREE.BoxGeometry(.004, .075, .12), metal(0xa9b0b7))); lam.position.set(.235, .037, 0);
  const caixa = (x, w, c) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c, roughness: .6 }); [[w, .004, .12, 0, .002, 0], [.004, .04, .12, -w / 2, .02, 0], [.004, .04, .12, w / 2, .02, 0], [w, .04, .004, 0, .02, -.06], [w, .04, .004, 0, .02, .06]].forEach(([a, b, c2, x2, y2, z2]) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c2), m); o.position.set(x2, y2, z2); g.add(o); }); g.position.x = x; K.add(g); };
  caixa(.18, .1, 0x2fa35a); caixa(.29, .1, 0x8d959d);
  const tipos = [["aluminio", 16, .013], ["plastico_pet", 14, .013], ["vidro", 12, .009], ["ferro", 8, .009]];
  const L = {}; tipos.forEach(([id, n, s], ti) => { L[id] = K.lote(id, n, i => ({ f: (i + ti * .37) / n % 1, z: (rnd() - .5) * .08, s, rot: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6), alc: .9 + rnd() * .3, pos: new V3() })); });
  const naEst = (x, p) => new V3(x, yB + .006, p.z);
  const trajeto = (id, p, u) => { const xa = lerp(x0 + .02, x1, u / .7);
    if (id === "ferro") { if (xa < -.12) return naEst(xa, p); const w = Math.min(1, (xa + .12) / .04); return new V3(-.12 + p.z * .2, lerp(yB + .006, .18, ease(w)), p.z); }
    if (u < .7) return naEst(xa, p); const w = (u - .7) / .3;
    if (id === "aluminio" && S.rotor) return new V3(x1 + w * .17 * p.alc, yB + .01 + w * .07 - w * w * .16, p.z);
    return new V3(x1 + w * .055, yB + .006 - w * w * .085, p.z); };
  const pilha = (id, p, i) => id === "ferro" ? new V3(-.12 + p.z * .2, .18, p.z) : new V3((id === "aluminio" ? .29 : .18) + ((i * 37) % 9 - 4) * .009, .008 + (i % 3) * .006, p.z);
  let modo = "parado"; const S = { rotor: false, est: false, t: 0 };
  const mover = () => Object.entries(L).forEach(([id, lo]) => lo.mover((i, p) => { if (modo === "parado") return { pos: naEst(lerp(x0 + .03, x1 - .06, p.f), p) }; if (modo === "fim") return { pos: pilha(id, p, i) };
    if (modo === "ima") return { pos: id === "ferro" ? new V3(-.12 + p.z * .2, .18, p.z) : naEst(lerp(x0 + .03, x1 - .06, p.f), p) };
    const u = (p.f + S.t * .12) % 1; return { pos: trajeto(id, p, u) }; }));
  K.anims.push(t => { S.t = t; if (S.rotor) rotor.rotation.z = -t * 18; if (S.est) tx.offset.x = -t * .5; if (modo === "roda") mover(); });
  const rI = K.rotulo("ímã suspenso: tira o aço", -.12, .26, .05), rR = K.rotulo("rotor de ímãs girando rápido", x1, .015, .09), rA = K.rotulo("alumínio é empurrado longe", .2, .1, .08), rN = K.rotulo("PET e vidro só caem", .15, .14, -.07), rF = K.rotulo("o alumínio não é atraído por ímã comum", -.05, .14, .07);
  const so = () => [rI, rR, rA, rN, rF].forEach(r => r.visible = false);
  const est = (m, est, rot) => { modo = m; S.est = est; S.rotor = rot; mover(); };
  return { titulo: "Correntes de Foucault: alumínio que pula", passos: [
    ["Material misturado na esteira", "Da coleta seletiva chegam, triturados, pedaços de latas de alumínio, de aço, de PET e de vidro. Todos andam juntos na esteira.", 4, k => { so(); est("parado", false, false); }],
    ["O ímã suspenso tira o aço", "O aço (ferro) é atraído por um ímã comum e sai primeiro. O alumínio também é metal, mas não é atraído por ímã: ele não é ferromagnético.", 4, k => { so(); est("ima", k > .2, false); rI.visible = rF.visible = k > .3; }],
    ["Rotor magnético girando rápido", "No rolo da ponta, um rotor com ímãs de polos alternados gira a cerca de 3000 rotações por minuto. O campo magnético que muda depressa induz correntes elétricas (correntes de Foucault) em todo pedaço que conduz eletricidade.", 4, k => { so(); est("ima", true, true); rR.visible = true; }],
    ["O alumínio é lançado para longe", "As correntes induzidas no alumínio criam um campo magnético contrário ao do rotor (lei de Lenz), e o pedaço é empurrado com força para a frente. PET e vidro não conduzem: só caem da ponta da esteira.", 9, k => { so(); est("roda", true, true); rA.visible = rN.visible = true; }],
    ["Resultado: três frações", "Aço no ímã, alumínio na caixa da frente e PET com vidro na caixa de perto. É assim que as usinas de reciclagem recuperam o alumínio das latas.", 4, k => { so(); est("fim", false, false); rA.visible = rN.visible = rI.visible = true; }]
  ] };
};

/* ---------- processos novos, bloco B: ciclone, coagulação e floculação, peneira molecular, crioconcentração ---------- */
C.ciclone = K => {
  mesa(K, .42, .3); const rw = y => y >= .2 ? .045 : y >= .1 ? .012 + .033 * (y - .1) / .1 : .012;
  const corpo = K.add(new THREE.Mesh(new THREE.LatheGeometry([[.012, .085], [.012, .1], [.045, .2], [.045, .28]].map(([r, y]) => new THREE.Vector2(r, y)), 56), vidroG(0xe6f3fa, .2)));
  const topo = K.add(new THREE.Mesh(new THREE.RingGeometry(.016, .045, 48), metal(0xa9b0b7))); topo.rotation.x = -PI / 2; topo.position.y = .28;
  const vf = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .11, 32, 1, true), vidroG(0xe6f3fa, .3))); vf.position.y = .265;
  K.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0, .32, 0), new V3(0, .345, 0), new V3(.03, .355, 0), new V3(.12, .355, 0)]), 30, .016, 16), vidroG(0xe6f3fa, .3)));
  const ent = K.add(new THREE.Mesh(new THREE.BoxGeometry(.13, .03, .022), vidroG(0xe6f3fa, .3))); ent.position.set(-.065, .262, .034);
  const vent = K.add(new THREE.Mesh(new THREE.BoxGeometry(.05, .07, .06), new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: .5 }))); vent.position.set(-.15, .25, .034);
  const helice = K.add(new THREE.Group()); helice.position.set(-.124, .262, .034); for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.002, .024, .007), metal(0xd0d4d8)); p.rotation.x = i * PI * 2 / 3; helice.add(p); }
  [[.06, 0], [-.03, .052], [-.03, -.052]].forEach(([x, z]) => { const l = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .2, 8), metal(0x5d6670))); l.position.set(x, .1, z); });
  const anelS = K.add(new THREE.Mesh(new THREE.TorusGeometry(.05, .003, 8, 40), metal(0x5d6670))); anelS.rotation.x = PI / 2; anelS.position.y = .2;
  const col = K.vaso("bequer", 0, 0, 0, { s: 1.3 });
  const monte = K.add(new THREE.Mesh(new THREE.ConeGeometry(.032, .03, 32), new THREE.MeshStandardMaterial({ color: 0xc89b5a, roughness: .95 }))); monte.position.y = .015;
  const nD = 110, nA = 70, pD = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.0022, 0), new THREE.MeshStandardMaterial({ color: 0xb98a4e, roughness: .9 }), nD), pA = new THREE.InstancedMesh(new THREE.SphereGeometry(.0013, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7fc3ff, transparent: true, opacity: .6 }), nA), d = new THREE.Object3D();
  K.add(pD); K.add(pA); const fD = [...Array(nD)].map(() => [rnd(), rnd()]), fA = [...Array(nA)].map(() => [rnd(), rnd()]);
  const entrada = (u, o) => new V3(lerp(-.12, 0, u), .262 + (o - .5) * .02, .036);
  const helix = (u, y0, y1, voltas, fr) => { const y = lerp(y0, y1, u), r = rw(y) * fr, a = PI / 2 - u * voltas * PI * 2; return new V3(Math.cos(a) * r, y, Math.sin(a) * r); };
  const S = { on: false, monte: 0 };
  K.anims.push(t => { helice.rotation.x = S.on ? t * 30 : 0; pD.visible = pA.visible = S.on; if (!S.on) return;
    for (let i = 0; i < nD; i++) { const [f, o] = fD[i], u = (f + t * .11) % 1; let p; if (u < .12) p = entrada(u / .12, o); else if (u < .85) p = helix((u - .12) / .73, .262, .1, 5, .93 - o * .08); else { const w = (u - .85) / .15; p = new V3(Math.cos(o * 9) * .01 * w, lerp(.1, .02 + S.monte * .03, w), Math.sin(o * 9) * .01 * w); }
      d.position.copy(p); d.rotation.set(t * 3 + i, i, 0); d.updateMatrix(); pD.setMatrixAt(i, d.matrix); } pD.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < nA; i++) { const [f, o] = fA[i], u = (f + t * .13) % 1; let p; if (u < .12) p = entrada(u / .12, o); else if (u < .5) p = helix((u - .12) / .38, .262, .15, 2.5, .8); else if (u < .88) { const w = (u - .5) / .38, a = -w * 6 * PI * 2, r = .008 + o * .005; p = new V3(Math.cos(a) * r, lerp(.15, .33, w), Math.sin(a) * r); } else { const w = (u - .88) / .12; p = new V3(lerp(0, .12, w), lerp(.33, .355, Math.min(1, w * 3)), 0); }
      d.position.copy(p); d.updateMatrix(); pA.setMatrixAt(i, d.matrix); } pA.instanceMatrix.needsUpdate = true; });
  const m = v => { S.monte = v; monte.visible = v > .02; monte.scale.set(Math.max(v, .05), Math.max(v, .05), Math.max(v, .05)); monte.position.y = .015 * Math.max(v, .05); };
  const rE = K.rotulo("ar com pó entra de lado (tangencial)", -.1, .31, .04), rP = K.rotulo("o pó vai para a parede e desce girando", .12, .2, 0), rA = K.rotulo("ar limpo sobe pelo centro e sai", .1, .39, 0), rC = K.rotulo("coletor de pó", .09, .05, .05);
  const so = () => [rE, rP, rA, rC].forEach(r => r.visible = false);
  return { titulo: "Separação ciclônica: tirar o pó do ar", passos: [
    ["O ar com pó entra de lado", "O ventilador empurra a mistura de ar e pó fino (serragem) pela entrada lateral, rente à parede. Por isso o ar começa a girar dentro do ciclone, como um redemoinho.", 5, k => { so(); S.on = true; m(.08); rE.visible = true; }],
    ["O giro joga o pó contra a parede", "Girando rápido, cada grão sente uma força centrífuga muitas vezes maior que o próprio peso. Os grãos, muito mais densos que o ar, vão para a parede, perdem velocidade e escorregam em espiral pelo cone.", 7, k => { so(); S.on = true; m(lerp(.08, .5, ease(k))); rP.visible = true; }],
    ["O ar limpo sai pelo centro", "No fundo do cone, o ar inverte o caminho e sobe girando pelo meio (o vórtice interno) até o tubo de saída no alto. O pó cai no coletor.", 7, k => { so(); S.on = true; m(lerp(.5, .85, ease(k))); rA.visible = rC.visible = true; }],
    ["Resultado: pó no coletor, ar limpo", "Sem filtro para entupir, o ciclone separa o sólido do gás pela diferença de densidade, usando a força centrífuga. Grãos muito finos (menores que uns 5 micrômetros) escapam e precisam de filtro depois.", 4, k => { so(); S.on = false; m(1); rC.visible = rA.visible = true; }]
  ] };
};

C.coagulacao = K => {
  mesa(K, .36, .28); const bq = K.vaso("bequer", 0, 0, 0, { s: 2.2 });
  const haste = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .32, 12), metal(0x8d959d))); haste.position.set(-.09, .16, -.06);
  const braco = K.add(new THREE.Mesh(new THREE.BoxGeometry(.1, .012, .02), metal(0x8d959d))); braco.position.set(-.045, .29, -.03); braco.rotation.y = -.55;
  const motor = K.add(new THREE.Mesh(new THREE.BoxGeometry(.04, .04, .04), new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: .5 }))); motor.position.set(0, .3, 0);
  const pa = K.add(new THREE.Group()); pa.add(new THREE.Mesh(new THREE.CylinderGeometry(.0025, .0025, .26, 10), metal(0xd0d4d8))); const lam = new THREE.Mesh(new THREE.BoxGeometry(.06, .025, .002), metal(0xd0d4d8)); lam.position.y = -.12; pa.add(lam); pa.position.set(0, .16, 0);
  const n = 220, NC = 18, part = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.0017, 0), new THREE.MeshStandardMaterial({ color: 0x8f5f33, roughness: .9 }), n), d = new THREE.Object3D(); K.add(part);
  const cent = [...Array(NC)].map(() => { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .036; return new V3(Math.cos(a) * r, .035 + rnd() * .1, Math.sin(a) * r); });
  const P = [...Array(n)].map((_, i) => { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .045, c = cent[i % NC], o = new V3((rnd() - .5) * .011, (rnd() - .5) * .008, (rnd() - .5) * .011), b = rnd() * 6.3, rb = Math.sqrt(rnd()) * .045; return { casa: new V3(Math.cos(a) * r, .01 + rnd() * .15, Math.sin(a) * r), c, o, lodo: new V3(Math.cos(b) * rb, .004 + rnd() * .01, Math.sin(b) * rb), f: rnd() }; });
  const S = { F: 0, D: 0, vel: 0, giro: 0, t0: 0 };
  K.anims.push(t => { const dt = Math.min(.05, t - S.t0); S.t0 = t; S.giro += dt * S.vel; pa.rotation.y = S.giro;
    for (let i = 0; i < n; i++) { const p = P[i], fl = p.c.clone().add(p.o), q = p.casa.clone().lerp(fl, ease(Math.min(1, S.F * 1.2 - p.f * .2 > 0 ? S.F * 1.2 - p.f * .2 : 0)));
      if (S.vel > 0) { const a = S.giro * (S.F > .5 ? .25 : .6), x = q.x * Math.cos(a) - q.z * Math.sin(a), z = q.x * Math.sin(a) + q.z * Math.cos(a); q.x = x; q.z = z; }
      const desce = ease(Math.max(0, Math.min(1, S.D * 1.3 - p.f * .3))); q.lerp(new V3(fl.x * .9, .004 + (p.o.y + .004) * .9, fl.z * .9), desce);
      if (S.F < .9 && S.D === 0) { q.x += Math.sin(t * 2.3 + i) * .0012; q.y += Math.cos(t * 1.9 + i * 1.3) * .0012; }
      d.position.copy(q); d.updateMatrix(); part.setMatrixAt(i, d.matrix); } part.instanceMatrix.needsUpdate = true; });
  const gotas = K.fluxo([[.025, .25, .02], [.025, .16, .02]], { n: 6, cor: 0xffffff, r: .0022, vel: .9, gota: true });
  const agua = D => { const turva = "#" + new THREE.Color("#b08655").lerp(new THREE.Color("#dcecf2"), D).getHexString(); bq.camadas([[0, .012 * D, "#6b4a2a", .9], [.012 * D, .075, turva, .55 - .25 * D]]); };
  const rT = K.rotulo("partículas finíssimas de argila (coloide): não assentam", 0, .2, .07), rQ = K.rotulo("coagulante: o Al³⁺ neutraliza as cargas (etapa química)", .02, .27, .06), rF = K.rotulo("flocos: muitas partículas grudadas", .1, .12, .06), rL = K.rotulo("lodo", .09, .02, .06), rC = K.rotulo("água clarificada", -.1, .14, .05);
  const so = () => [rT, rQ, rF, rL, rC].forEach(r => r.visible = false);
  const est = (F, D, vel, g) => { S.F = F; S.D = D; S.vel = vel; gotas.ligar(g); agua(D); };
  return { titulo: "Coagulação e floculação: clarear a água barrenta", passos: [
    ["Água turva que não assenta", "Na água barrenta há partículas de argila tão pequenas (coloides) que não assentam sozinhas nem em dias. Todas têm carga elétrica negativa e se repelem: não conseguem se juntar.", 4, k => { so(); est(0, 0, 0, false); rT.visible = k > .2; }],
    ["Coagulação: coagulante e mistura rápida", "Coloca-se um coagulante, como o sulfato de alumínio, e agita-se rápido por cerca de 1 minuto. O Al³⁺ reage com a água e neutraliza as cargas das partículas. Esta etapa é uma transformação química.", 5, k => { so(); est(.12 * ease(k), 0, 14, k < .6); rQ.visible = true; }],
    ["Floculação: mistura lenta", "Com agitação lenta, por 15 a 20 minutos, as partículas sem carga se encontram e grudam, presas num gel de hidróxido de alumínio. Formam flocos grandes, que já dá para ver.", 7, k => { so(); est(lerp(.12, 1, ease(k)), 0, 2.5, false); rF.visible = k > .5; }],
    ["Sedimentação dos flocos", "Sem agitação, os flocos, muito maiores e mais pesados que as partículas sozinhas, descem em poucos minutos. A água vai clareando.", 6, k => { so(); est(1, ease(k), 0, false); rF.visible = k < .5; rL.visible = k > .6; }],
    ["Resultado: água clarificada e lodo", "Água clara em cima e lodo no fundo. A separação dos flocos é física (sedimentação, decantação e depois filtração). Ainda falta filtrar e desinfetar: água clara não é o mesmo que água potável.", 4, k => { so(); est(1, 1, 0, false); rL.visible = rC.visible = true; }]
  ] };
};

C.peneiraMolecular = K => {
  mesa(K, .52, .3); const xC = -.1, yB = .15, yT = .33, Rc = .024;
  const tubo = K.add(new THREE.Mesh(new THREE.CylinderGeometry(Rc, Rc, yT - yB, 36, 1, true), vidroG(0xeaf5fb, .22))); tubo.position.set(xC, (yB + yT) / 2, 0);
  const ponta = K.add(new THREE.Mesh(new THREE.CylinderGeometry(Rc, .004, .03, 36, 1, true), vidroG(0xeaf5fb, .3))); ponta.position.set(xC, yB - .015, 0);
  const haste = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .36, 12), metal(0x8d959d))); haste.position.set(xC, .18, -.06);
  [.2, .3].forEach(y => { const b = K.add(new THREE.Mesh(new THREE.BoxGeometry(.012, .008, .04), metal(0x8d959d))); b.position.set(xC, y, -.04); });
  const nb = 240, bolas = new THREE.InstancedMesh(new THREE.SphereGeometry(.0048, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8 }), nb), d = new THREE.Object3D(), Yb = [];
  for (let i = 0; i < nb; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * (Rc - .005), y = yB + .006 + rnd() * (yT - yB - .04); Yb.push(y); d.position.set(xC + Math.cos(a) * r, y, Math.sin(a) * r); d.updateMatrix(); bolas.setMatrixAt(i, d.matrix); } K.add(bolas);
  const frente = (f, regen = 0) => { const yf = lerp(yT, yB, f); for (let i = 0; i < nb; i++) { const sat = Yb[i] > yf ? 1 - regen : 0; bolas.setColorAt(i, new THREE.Color(0xd9c9a3).lerp(new THREE.Color(0x8fb3cf), sat * .8)); } bolas.instanceColor.needsUpdate = true; };
  const erl = K.vaso("erlenmeyer", xC, 0, 0);
  const fr = K.vaso("erlenmeyer", -.24, 0, 0); fr.camadas([[0, .05, "#eef6fa", .45]]);
  K.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(-.24, .1, 0), new V3(-.24, .37, 0), new V3(-.17, .39, 0), new V3(xC, .36, 0), new V3(xC, .32, 0)]), 40, .003, 8), vidroG(0xeaf5fb, .4)));
  const desce = K.fluxo([[xC + .008, yT - .01, .006], [xC - .006, .27, -.006], [xC + .006, .21, .006], [xC - .004, yB, 0]], { n: 30, cor: 0xbfe0f2, r: .0022, vel: .35, op: .6 });
  const sai = K.fluxo([[xC, yB - .03, 0], [xC, .06, 0]], { cor: 0xeef6fa, r: .0018, vel: .9, op: .9, jato: true });
  const vapor = K.fluxo([[xC, yT, 0], [xC + .02, yT + .04, .01], [xC + .05, yT + .08, 0]], { n: 20, cor: 0xffffff, r: .002, vel: .5, op: .5 });
  const visor = painel(K, .1, .03, xC, .025, .07);
  /* lupa: poros da zeólita e moléculas */
  const lupa = K.add(new THREE.Group()); lupa.position.set(.13, .2, 0);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(.085, .005, 10, 64), new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .4 })); lupa.add(aro);
  const fundo = new THREE.Mesh(new THREE.CircleGeometry(.083, 64), new THREE.MeshBasicMaterial({ color: 0xf6fbff, transparent: true, opacity: .92 })); fundo.position.z = -.003; lupa.add(fundo);
  const placa = new THREE.Mesh(new THREE.BoxGeometry(.05, .13, .01), new THREE.MeshStandardMaterial({ color: 0xd9c9a3, roughness: .8 })); placa.position.set(-.03, 0, 0); lupa.add(placa);
  const poros = [-.04, 0, .04].map(y => { const p = new THREE.Mesh(new THREE.TorusGeometry(.0085, .0022, 8, 24), new THREE.MeshStandardMaterial({ color: 0x7a6a48 })); p.position.set(-.004, y, .006); p.rotation.y = PI / 2; lupa.add(p); const b = new THREE.Mesh(new THREE.CircleGeometry(.0085, 20), new THREE.MeshBasicMaterial({ color: 0x3a3222 })); b.position.set(-.0045, y, .006); b.rotation.y = PI / 2; lupa.add(b); return y; });
  const esf = (c, r) => new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshStandardMaterial({ color: c, roughness: .35 }));
  const aguaM = () => { const g = new THREE.Group(); g.add(esf(0xe53935, .0055)); [-1, 1].forEach(s => { const h = esf(0xffffff, .0035); h.position.set(s * .005, .0035, 0); g.add(h); }); return g; };
  const etanolM = () => { const g = new THREE.Group(); [[-.012, 0, 0x555b63, .0065], [0, .004, 0x555b63, .0065], [.011, -.002, 0xe53935, .006]].forEach(([x, y, c, r]) => { const a = esf(c, r); a.position.set(x, y, 0); g.add(a); }); [[-.019, .004], [-.013, -.008], [.001, .012], [.017, .004]].forEach(([x, y]) => { const h = esf(0xffffff, .0034); h.position.set(x, y, 0); g.add(h); }); return g; };
  const AG = poros.map((y, i) => { const m = aguaM(); lupa.add(m); return { m, alvo: new V3(-.004, y, .006), de: new V3(.06, y + .02 - i * .01, .01), f: i * .15 }; });
  const ET = [0, 1].map(i => { const m = etanolM(); lupa.add(m); return { m, f: i * .5 }; });
  const S = { lupa: 0 }; K.anims.push(t => { lupa.visible = S.lupa > 0; if (!S.lupa) return; AG.forEach(a => { const u = Math.min(1, Math.max(0, (S.lupa - a.f) / .5)); a.m.position.copy(a.de.clone().lerp(a.alvo, ease(u))); a.m.rotation.z = t + a.f * 9; });
    ET.forEach((e, i) => { const u = (t * .12 + e.f) % 1; e.m.position.set(.035 + i * .012, lerp(.065, -.065, u), .012); e.m.rotation.z = t * .5 + i; }); });
  const rCol = K.rotulo("coluna com zeólita 3A (peneira molecular)", xC, .4, .05), rA = K.rotulo("água (0,27 nm) entra e fica", .1, .315, 0), rE = K.rotulo("etanol (0,45 nm) não cabe", .1, .085, .02), rP = K.rotulo("poro: 0,3 nm", .2, .23, .02), rF = K.rotulo("etanol anidro", xC + .04, .07, .06);
  const so = () => [rCol, rA, rE, rP, rF].forEach(r => r.visible = false);
  const est = ({ f = 0, regen = 0, fl = false, saiOn = false, vap = false, lu = 0, teor, n2 = .0 }) => { frente(f, regen); desce.ligar(fl); sai.ligar(saiOn); vapor.ligar(vap); S.lupa = lu; erl.camadas([[0, n2, "#f3f8fb", .5]]); visor.texto([`etanol: ${teor}`]); };
  return { titulo: "Peneira molecular: etanol além do azeótropo", passos: [
    ["O limite da destilação", "Destilando etanol e água, o máximo que se consegue é cerca de 95,6% de etanol (em massa). Essa mistura é azeotrópica: ferve a 78,2 °C como se fosse uma substância só, e o vapor tem a mesma composição do líquido.", 4, k => { so(); est({ teor: "95,6%" }); }],
    ["Passar pela peneira molecular", "O etanol hidratado atravessa uma coluna cheia de bolinhas de zeólita 3A, um mineral sintético cheio de poros de 0,3 nm, todos do mesmo tamanho. (Na indústria, quase sempre passa como vapor.)", 5, k => { so(); est({ fl: true, f: .1 * ease(k), teor: "95,6%" }); rCol.visible = true; }],
    ["A água fica presa nos poros", "A molécula de água (cerca de 0,27 nm) entra nos poros e fica adsorvida. A de etanol (cerca de 0,45 nm) não cabe e passa direto pela coluna.", 8, k => { so(); est({ fl: true, saiOn: true, f: lerp(.1, .55, ease(k)), lu: k, n2: .02 * ease(k), teor: "99,5%" }); rA.visible = rE.visible = rP.visible = true; }],
    ["Resultado: etanol anidro", "Sai etanol com mais de 99,3%: o etanol anidro, que é misturado à gasolina no Brasil. A peneira passa do limite do azeótropo porque não depende da ebulição, e sim do tamanho das moléculas.", 4, k => { so(); est({ f: .55, n2: .03, lu: 1, teor: "99,5%" }); rF.visible = true; }],
    ["Regenerar a peneira", "Quando a zeólita fica saturada de água, a coluna é aquecida ou a pressão é reduzida: a água sai dos poros como vapor e a peneira pode ser usada de novo. As usinas alternam duas colunas.", 5, k => { so(); est({ f: .55, regen: ease(k), vap: k < .8, n2: .03, teor: "99,5%" }); rCol.visible = true; }]
  ] };
};

C.crio = K => {
  mesa(K, .56, .32); const xB = -.1, s = 1.6, bq = K.vaso("bequer", xB, 0, 0, { s });
  const frz = K.add(new THREE.Mesh(new THREE.BoxGeometry(.15, .2, .14), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, transparent: true, opacity: .14, roughness: .1, depthWrite: false, side: THREE.DoubleSide }))); frz.position.set(xB, .1, 0);
  const frzA = K.add(new THREE.Mesh(new THREE.BoxGeometry(.152, .202, .142), new THREE.MeshBasicMaterial({ color: 0x9cc8f0, wireframe: true, transparent: true, opacity: .35 }))); frzA.position.copy(frz.position);
  const H = .06, ri = bq.raio(.03) * .97; let chave = "";
  const casca = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial({ color: 0xeef6ff, roughness: .3, transparent: true, opacity: .5, depthWrite: false })); casca.renderOrder = 3; bq.add(casca);
  const gelo = f => { const k = Math.round(f * 40); if ("" + k === chave) return; chave = "" + k; casca.visible = f > .01; if (!casca.visible) return; const rin = ri * (1 - .72 * f), hT = H * (.3 + .7 * Math.min(1, f * 1.2)); casca.geometry.dispose(); casca.geometry = new THREE.LatheGeometry([[rin, .002], [ri, .002], [ri, H], [rin, H], [rin, .002]].map(([r, y]) => new THREE.Vector2(r, y)), 48); };
  const suco = c => bq.camadas([[0, H, c, .78]]);
  const funil = K.peca("funil-vidro", .1, .06, 0); const erl = K.vaso("bequer", .1, 0, 0, { s: 1.2 });
  const bloco = K.add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .026, .045, 40), new THREE.MeshPhysicalMaterial({ color: 0xf5a623, roughness: .3, transparent: true, opacity: .9 }))); bloco.position.set(.1, .192, 0);
  const pinga = K.fluxo([[.1, .06, 0], [.1, .02, 0]], { n: 4, cor: 0xc8610a, r: .0024, vel: .8, gota: true });
  const visor = painel(K, .1, .03, xB, .18, .0715);
  const rG = K.rotulo("o gelo se forma das paredes para dentro", xB, .26, .05), rL = K.rotulo("o líquido do meio fica mais doce e concentrado", xB - .02, .02, .1), rP = K.rotulo("gelo quase só de água (fica claro)", .16, .25, 0), rC = K.rotulo("suco concentrado", .17, .03, .07);
  const so = () => [rG, rL, rP, rC].forEach(r => r.visible = false);
  const est = ({ f = 0, cs = "#f5a623", frio = false, bl = false, cb = "#f5a623", pg = false, n = 0, T }) => { gelo(f); if (bl) bq.camadas([]); else suco(cs); frz.visible = frzA.visible = frio; visor.visible = frio; if (T) visor.texto([T]); bloco.visible = bl; bloco.material.color.set(cb); pinga.ligar(pg); erl.camadas([[0, n * .6, "#c8610a", .85]]); casca.visible = f > .01 && !bl; };
  return { titulo: "Crioconcentração: concentrar o suco congelando", passos: [
    ["Congelar devagar", "O suco vai para o congelador. O frio entra pelas paredes do copo, e o gelo começa a se formar ali, crescendo para o meio.", 5, k => { so(); est({ f: .45 * ease(k), cs: corHex(0xf5a623, 0xe8870f, ease(k)), frio: true, T: `${Math.round(lerp(20, -6, ease(k)))} °C` }); rG.visible = k > .3; }],
    ["O gelo é quase só água", "Quando a água congela devagar, os cristais de gelo se organizam só com moléculas de água e empurram o açúcar, os ácidos e o sabor para o líquido que ainda não congelou. O meio fica cada vez mais concentrado.", 6, k => { so(); est({ f: lerp(.45, .8, ease(k)), cs: corHex(0xe8870f, 0xc8610a, ease(k)), frio: true, T: "−6 °C" }); rG.visible = rL.visible = true; }],
    ["Separar o líquido concentrado", "Outra forma: congela-se o suco inteiro e deixa-se o bloco descongelar sobre um funil. As primeiras gotas que escorrem são as mais concentradas; o gelo que fica vai ficando cada vez mais claro.", 8, k => { so(); est({ f: 0, bl: true, cb: corHex(0xf5a623, 0xfff3dc, ease(k)), pg: true, n: .035 * ease(k), cs: "#f5a623" }); rP.visible = rC.visible = k > .4; }],
    ["Resultado: suco concentrado sem ferver", "A água sai como gelo, sem aquecer: o aroma e as vitaminas se conservam melhor do que na evaporação. A indústria usa a crioconcentração para sucos, café e vinhos especiais.", 4, k => { so(); est({ f: 0, bl: true, cb: "#fff3dc", n: .035 }); rP.visible = rC.visible = true; }]
  ] };
};
const corHex = (a, b, k) => "#" + corEntre(a, b, k).getHexString();

export const CENA_DE = {
  catacao: K => C.catacao(K), peneiracao: K => C.peneiracao(K), ventilacao: K => C.ventilacao(K), levigacao: K => C.levigacao(K), "levigacao-garimpo": K => C.levigacao(K, true),
  "separacao-magnetica": K => C.magnetica(K), flotacao: K => C.flotacao(K), "flotacao-densidade": K => C.flotacao(K, "plastico"), "flotacao-bolhas": K => C.flotacaoBolhas(K),
  "dissolucao-fracionada": K => C.dissolucao(K), "sedimentacao-fracionada": K => C.sedimentacao(K), decantacao: K => C.decantacaoSL(K), "decantacao-sl": K => C.decantacaoSL(K),
  "decantacao-ll": K => C.decantacaoLL(K), sifonacao: K => C.sifonacao(K), filtracao: K => C.filtracao(K), "filtracao-vacuo": K => C.vacuo(K), centrifugacao: K => C.centrifugacao(K),
  "centrifugacao-sangue": K => C.centrifugacao(K, true), evaporacao: K => C.evaporacao(K), "evaporacao-solvente": K => C.evaporacao(K, true), "cristalizacao-fracionada": K => C.cristalizacao(K),
  "destilacao-simples": (K, X) => C.destilacao(K, X.PLANO), "destilacao-fracionada": (K, X) => C.destilacao(K, X.PLANO, "fracionada"), "destilacao-cachaca": K => C.cachaca(K),
  "destilacao-petroleo": K => C.petroleo(K), "liquefacao-fracionada": K => C.ar(K), "fusao-fracionada": K => C.fusao(K), sublimacao: K => C.sublimacao(K),
  "cromatografia-papel": K => C.cromatografia(K), eta: K => C.eta(K),
  sedimentacao: K => C.sedimentacaoSimples(K), prensagem: K => C.prensagem(K), cristalizacao: K => C.cristalizacaoCu(K), recristalizacao: K => C.recristalizacao(K), "destilacao-vacuo": (K, X) => C.destilacao(K, X.PLANO, "vacuo"),
  "destilacao-arraste": (K, X) => C.destilacao(K, X.PLANO, "arraste"), "extracao-ll": K => C.extracaoLL(K), "extracao-sl": K => C.extracaoSL(K), soxhlet: K => C.soxhlet(K), ccd: K => C.ccd(K),
  "cromatografia-coluna": K => C.coluna(K), cg: K => C.cromInstr(K, "cg"), hplc: K => C.cromInstr(K, "hplc"), adsorcao: K => C.adsorcao(K), dialise: K => C.dialise(K), liofilizacao: K => C.liofilizacao(K), "extracao-supercritica": K => C.supercritico(K), "separacao-eletrostatica": K => C.eletrostatica(K), "correntes-foucault": K => C.foucault(K), "separacao-ciclonica": K => C.ciclone(K), "coagulacao-floculacao": K => C.coagulacao(K), "peneira-molecular": K => C.peneiraMolecular(K), crioconcentracao: K => C.crio(K),
  "osmose-reversa": K => C.membrana(K, "osmose-reversa"), ultrafiltracao: K => C.membrana(K, "ultrafiltracao"), nanofiltracao: K => C.membrana(K, "nanofiltracao"), "troca-ionica": K => C.trocaIonica(K), eletroforese: K => C.eletroforese(K)
};
