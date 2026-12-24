/* SeparaLab 360° · Físico ou químico? com os materiais de verdade.
   Cada situação tem uma cena 3D animada (antes → depois), feita com as peças do LABQUIM (kit de cenas3d.js)
   e com objetos do dia a dia criados aqui; depois da resposta, um quadro de partículas mostra se as
   substâncias continuam as mesmas (físico) ou se surgem substâncias novas (químico).
   Esquemas de partículas simplificados: mostram quais substâncias existem antes e depois, não quantas. */
import * as THREE from "three";
import { kit } from "./cenas3d.js?v=20261224c";
import { malha, agua, copo, bolhas, fumaca, std, fis, ciclo, entre, prego } from "./materia3d.js?v=20261224c";

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k;
let semente = 7; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
const comAnims = (K, tick, extra = {}) => ({ g: K.g, tick: t => { tick(t); K.anims.forEach(a => a(t)); }, ...extra });

/* ---------- as cenas ---------- */
export const CENAS_FQ = {
  /* ferro + oxigênio + água → óxido de ferro hidratado (ferrugem); um prego seco ao lado serve de comparação */
  prego: L => { const K = kit(L);
    const bq = K.vaso("bequer", 0, 0, 0); bq.camadas([[0, .035, "#cfe8f3", .45]]);
    const m = std({ color: 0x8c9096, metalness: .85, roughness: .35 }), p = prego(m); p.rotation.z = .32; p.position.set(-.006, .008, 0); K.add(p);
    const seco = prego(std({ color: 0x8c9096, metalness: .85, roughness: .35 })); seco.rotation.set(0, .4, PI / 2); seco.position.set(.11, .003, .03); K.add(seco);
    const c0 = new THREE.Color(0x8c9096), c1 = new THREE.Color(0x8e3f17), a0 = new THREE.Color("#cfe8f3"), a1 = new THREE.Color("#d9a777");
    return comAnims(K, t => { const k = entre(ciclo(t, 9), .1, .8); m.color.copy(c0).lerp(c1, k); m.metalness = .85 - .75 * k; m.roughness = .35 + .6 * k;
      bq.camadas([[0, .035, "#" + a0.clone().lerp(a1, k * .6).getHexString(), .45 + k * .15]]); }); },

  /* sacarose sólida se dispersa na água do café: continua sacarose */
  cafe: L => { const K = kit(L); const por = K.M.porcelana().clone(); por.side = THREE.DoubleSide;
    K.add(malha(new THREE.CylinderGeometry(.06, .05, .005, 48), por, 0, .0025, 0));
    const xi = new THREE.Group(); xi.add(malha(new THREE.CylinderGeometry(.036, .026, .058, 48, 1, true), por, 0, .034, 0), malha(new THREE.CylinderGeometry(.026, .026, .004, 40), por, 0, .007, 0));
    const asa = malha(new THREE.TorusGeometry(.013, .0035, 12, 32, PI * 1.3), por, .038, .036, 0); asa.rotation.z = -PI * .65; xi.add(asa);
    const cafe = malha(new THREE.CylinderGeometry(.033, .033, .002, 48), std({ color: 0x3b1f0e, roughness: .15, metalness: .1 }), 0, .056, 0); xi.add(cafe); K.add(xi);
    const cubo = malha(new THREE.BoxGeometry(.012, .012, .012), std({ color: 0xfbfbf8, roughness: .95 }), 0, .12, 0); K.add(cubo);
    const col = malha(new THREE.BoxGeometry(.004, .002, .08), std({ color: 0xc9ced3, metalness: .9, roughness: .25 }), 0, .07, 0); col.rotation.x = -.9; K.add(col);
    const fu = fumaca(8, .06, .06); K.add(fu);
    return comAnims(K, t => { const k = ciclo(t, 8), cai = entre(k, .05, .25), dis = entre(k, .28, .85);
      cubo.position.y = lerp(.12, .056, cai); cubo.rotation.y = t; cubo.scale.setScalar(Math.max(.01, 1 - dis)); cubo.visible = dis < .99;
      const a = t * 2.2; col.position.set(Math.cos(a) * .012, .07, Math.sin(a) * .012); col.rotation.y = -a; fu.userData.mover(t, .7); }); },

  /* lactose → ácido lático (bactérias); a caseína coagula e o leite talha */
  leite: L => { const K = kit(L); const cp = copo(.03, .1); K.add(cp);
    const lm = std({ color: 0xfbf8ef, roughness: .5, transparent: true, opacity: .97 }), liq = malha(new THREE.CylinderGeometry(.028, .026, .075, 48), lm, 0, .0385, 0); K.add(liq);
    const grumos = new THREE.Group(); K.add(grumos); const gm = std({ color: 0xfffdf4, roughness: .9 });
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.3, r = rnd() * .02, o = malha(new THREE.DodecahedronGeometry(.0035 + rnd() * .003, 0), gm, Math.cos(a) * r, .045 + rnd() * .03, Math.sin(a) * r); grumos.add(o); }
    const c0 = new THREE.Color(0xfbf8ef), c1 = new THREE.Color(0xf0e7b5);
    return comAnims(K, t => { const k = entre(ciclo(t, 9), .1, .8); lm.color.copy(c0).lerp(c1, k); lm.opacity = .97 - .35 * k;
      grumos.children.forEach((o, i) => o.scale.setScalar(Math.max(.01, entre(k, i / 40, i / 40 + .3)))); }); },

  /* água líquida → vapor de água: as bolhas são de vapor */
  agua: L => { const K = kit(L); K.peca("tripe", 0, 0, 0); K.peca("tela", 0, .2, 0); const fogo = K.chamas(K.peca("bico-bunsen", 0, 0, 0)); fogo(true);
    const bq = K.vaso("bequer", 0, .204, 0); bq.camadas([[0, .05, "#bfe3f3", .5]]);
    const bo = bolhas(40, .026, .21, .252, .0022), fu = fumaca(14, .29, .1); K.add(bo); K.add(fu);
    return comAnims(K, t => { const k = ciclo(t, 8), f = entre(k, .05, .4); bo.userData.mover(t * 1.6, f > .3 ? f : 0); fu.userData.mover(t, f); }); },

  /* bicarbonato + ácido cítrico → citrato de sódio + água + gás carbônico */
  efervescente: L => { const K = kit(L); const bq = K.vaso("bequer", 0, 0, 0); bq.camadas([[0, .06, "#d7eef7", .45]]);
    const com = malha(new THREE.CylinderGeometry(.013, .013, .004, 32), std({ color: 0xffffff, roughness: .95 }), 0, .006, 0); K.add(com);
    const bo = bolhas(90, .03, .006, .062, .0015); K.add(bo); const esp = malha(new THREE.CylinderGeometry(.031, .031, .003, 40), std({ color: 0xffffff, roughness: 1, transparent: true, opacity: .0 }), 0, .062, 0); K.add(esp);
    return comAnims(K, t => { const k = ciclo(t, 8), s = 1 - .92 * entre(k, .05, .85); com.scale.set(s, 1, s); bo.userData.mover(t * 2.2, s > .12 ? 1 : 0); esp.material.opacity = s > .12 ? .55 * (1 - s) + .1 : 0; }); },

  /* areia retida no papel, água com sal passa (filtrado); a água evapora na cápsula e o sal volta a aparecer */
  saleareia: L => { const K = kit(L);
    K.peca("suporte", 0, 0, -.02); K.peca("argola", 0, .17, .055, { ry: -PI / 2 }); K.peca("funil-vidro", 0, .13, .145); const erl = K.vaso("erlenmeyer", 0, 0, .145);
    const papel = K.add(new THREE.Mesh(new THREE.ConeGeometry(.038, .045, 32, 1, true), std({ color: 0xfbfbf7, roughness: 1, side: THREE.DoubleSide }))); papel.rotation.x = PI; papel.position.set(0, .231, .145);
    K.lote("areia", 160, () => { const a = rnd() * 6.3, r = rnd() * .03; return { pos: V(Math.cos(a) * r * .5, .214 + (r / .034) * .02, .145 + Math.sin(a) * r * .5), s: .0025 }; });
    const pinga = K.fluxo([[0, .13, .145], [0, .03, .145]], { n: 6, r: .0022, vel: .9, gota: true }); pinga.ligar(true);
    const cap = K.vaso("capsula", .2, 0, .1, { s: 1.1 }); cap.camadas([[0, .012, "#dff1f8", .5]]);
    const sal = K.lote("nacl", 40, () => { const a = rnd() * 6.3, r = rnd() * .025; return { pos: V(.2 + Math.cos(a) * r, .006, .1 + Math.sin(a) * r), s: .003 }; });
    return comAnims(K, t => { const k = ciclo(t, 10); erl.camadas([[0, .01 + .04 * entre(k, 0, .6), "#dff1f8", .45]]);
      const ev = entre(k, .35, .85); cap.camadas(ev < .98 ? [[0, .012 * (1 - ev), "#dff1f8", .5]] : []); sal.mover((i, p) => ({ pos: p.pos, s: .003 * entre(ev, i / 60, i / 60 + .4) + .00001 })); }); },

  /* massa crua → bolo: o fermento libera CO₂ e a superfície doura (reação de Maillard) */
  bolo: L => { const K = kit(L);
    const met = std({ color: 0xb9bec4, metalness: .85, roughness: .35, side: THREE.DoubleSide });
    K.add(malha(new THREE.CylinderGeometry(.065, .062, .05, 56, 1, true), met, 0, .025, 0), malha(new THREE.CylinderGeometry(.062, .062, .002, 56), met, 0, .001, 0));
    const mm = std({ color: 0xf2d98a, roughness: .85 }), massa = malha(new THREE.CylinderGeometry(.061, .06, 1, 56), mm, 0, 0, 0); K.add(massa);
    const topo = malha(new THREE.SphereGeometry(.061, 48, 16, 0, PI * 2, 0, PI / 2), mm, 0, 0, 0); K.add(topo);
    const c0 = new THREE.Color(0xf2d98a), c1 = new THREE.Color(0xb5682a), fu = fumaca(10, .06, .08); K.add(fu);
    return comAnims(K, t => { const k = entre(ciclo(t, 9), .08, .8), h = lerp(.018, .042, k); massa.scale.y = h; massa.position.y = h / 2 + .002; topo.position.y = h + .002; topo.scale.y = lerp(.08, .32, k);
      mm.color.copy(c0).lerp(c1, entre(k, .4, 1)); fu.userData.mover(t, k > .5 ? .6 : 0); }); },

  /* naftaleno sólido → naftaleno gasoso (sublimação) */
  naftalina: L => { const K = kit(L); K.peca("placa-petri", 0, 0, 0);
    const bm = std({ color: 0xfafafa, roughness: .55 }), bolas = [[-.015, -.01], [.012, -.014], [0, .012], [.022, .01], [-.022, .016]].map(([x, z]) => K.add(malha(new THREE.SphereGeometry(.009, 28, 20), bm, x, .012, z)));
    const fu = fumaca(10, .02, .07); K.add(fu);
    return comAnims(K, t => { const k = entre(ciclo(t, 9), .05, .9), s = 1 - .75 * k; bolas.forEach(b => { b.scale.setScalar(s); b.position.y = .003 + .009 * s; }); fu.userData.mover(t * .6, .35); }); },

  /* pólvora (KNO₃, C, S) queima: luz, calor, gases novos. Só virtual. */
  fogos: L => { const K = kit(L);
    const fog = new THREE.Group(); K.add(fog);
    fog.add(malha(new THREE.CylinderGeometry(.006, .006, .05, 20), std({ color: 0xc8262c, roughness: .6 }), 0, .025, 0), malha(new THREE.ConeGeometry(.0075, .014, 20), std({ color: 0xf2c230, roughness: .5 }), 0, .057, 0), malha(new THREE.CylinderGeometry(.0012, .0012, .08, 8), std({ color: 0xc9a46a, roughness: .9 }), .007, -.02, 0));
    const n = 140, cores = [0xff3b30, 0xffd60a, 0x34c759, 0x0a84ff, 0xff9f0a, 0xbf5af2], im = new THREE.InstancedMesh(new THREE.SphereGeometry(.0028, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), n), o = new THREE.Object3D();
    const dir = [...Array(n)].map(() => V(rnd() - .5, rnd() - .5, rnd() - .5).normalize()); dir.forEach((_, i) => im.setColorAt(i, new THREE.Color(cores[i % cores.length]))); im.frustumCulled = false; K.add(im);
    const rastro = fumaca(10, 0, .05); K.add(rastro);
    return comAnims(K, t => { const k = ciclo(t, 7), sobe = entre(k, .05, .38), y = lerp(.02, .2, sobe); fog.visible = k < .4; fog.position.y = y - .02; rastro.position.y = y - .05; rastro.userData.mover(t * 2, k < .4 && k > .05 ? .8 : 0);
      const e = entre(k, .4, .95); im.visible = k >= .4; dir.forEach((d, i) => { o.position.set(d.x * .09 * e, .2 + d.y * .09 * e - .06 * e * e, d.z * .09 * e); o.scale.setScalar(Math.max(.01, 1 - e * .9)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; }, { vista: [.2, .5, 1] }); },

  /* o vidro se parte: muda a forma, a substância continua a mesma */
  vidro: L => { const K = kit(L);
    const vm = fis({ color: 0xe9f6fb, transparent: true, opacity: .35, roughness: .02, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), cols = 5, lins = 4, w = .12 / cols, h = .09 / lins;
    const cacos = []; for (let i = 0; i < cols; i++) for (let j = 0; j < lins; j++) { const c = malha(new THREE.BoxGeometry(w * (.92 + rnd() * .1), h * (.92 + rnd() * .1), .003), vm, 0, 0, 0); K.add(c);
      const ini = V(-.06 + w * (i + .5), .005 + h * (j + .5), 0), fim = V(ini.x * 1.6 + (rnd() - .5) * .08, .0016, (rnd() - .5) * .12); cacos.push({ c, ini, fim, r: V(PI / 2 + (rnd() - .5) * .3, rnd() * 6, (rnd() - .5) * .4), atraso: rnd() * .15 }); }
    return comAnims(K, t => { const k = ciclo(t, 7); cacos.forEach(({ c, ini, fim, r, atraso }) => { const u = entre(k, .3 + atraso, .55 + atraso); c.position.set(lerp(ini.x, fim.x, u), lerp(ini.y, fim.y, u * u), lerp(ini.z, fim.z, u)); c.rotation.set(r.x * u, r.y * u, r.z * u); }); }); },

  /* CO₂ + H₂O → glicose + O₂ com luz: a planta aquática solta bolhas de oxigênio */
  fotossintese: L => { const K = kit(L); const bq = K.vaso("bequer", 0, 0, 0); bq.camadas([[0, .075, "#cfeaf4", .4]]);
    const verde = std({ color: 0x2f8f3a, roughness: .6 }), folha = std({ color: 0x3fae47, roughness: .55, side: THREE.DoubleSide }), planta = new THREE.Group(); K.add(planta);
    const curva = new THREE.CatmullRomCurve3([V(0, .004, 0), V(.006, .03, .004), V(-.004, .055, 0), V(.003, .072, -.003)]); planta.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 40, .0012, 6), verde));
    for (let i = 0; i < 24; i++) { const p = curva.getPointAt(.08 + i / 26), f = malha(new THREE.SphereGeometry(.006, 10, 6), folha, p.x, p.y, p.z); f.scale.set(.35, .08, 1); f.rotation.set(.3, i * 2.4, .6); planta.add(f); }
    const bo = bolhas(26, .006, .02, .075, .0016); K.add(bo);
    const lamp = new THREE.Group(); lamp.add(malha(new THREE.ConeGeometry(.03, .03, 32, 1, true), std({ color: 0x33475b, metalness: .5, roughness: .4, side: THREE.DoubleSide }), 0, 0, 0), malha(new THREE.SphereGeometry(.012, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff3c4, toneMapped: false }), 0, -.008, 0));
    lamp.position.set(-.09, .16, 0); lamp.rotation.z = -.7; K.add(lamp); K.add(malha(new THREE.CylinderGeometry(.002, .002, .16, 8), std({ color: 0x55606b, metalness: .6 }), -.11, .08, 0));
    return comAnims(K, t => { const k = ciclo(t, 8), on = k > .1; lamp.children[1].material.color.set(on ? 0xfff3c4 : 0x666666); bo.userData.mover(t * .8, on ? 1 : 0); planta.rotation.y = Math.sin(t * .5) * .1; }); },

  /* Fe + S → FeS (aquecimento): brilho, sólido novo e preto que o ímã não atrai. Só virtual. */
  ferroenxofre: L => { const K = kit(L);
    const fogo = K.chamas(K.peca("bico-bunsen", 0, 0, 0)); fogo(true);
    const tubo = K.vaso("tubo", 0, .16, 0); tubo.rotation.z = -.5; tubo.camadas([[0, .016, "#b9a44a", .97]]);
    const pin = K.peca("pinca-madeira", .05, .23, 0, { rz: -.5 });
    const ima = new THREE.Group(), vm = std({ color: 0xd22d2d, roughness: .45 }), pm = std({ color: 0xc9ced3, metalness: .9, roughness: .3 });
    const arco = malha(new THREE.TorusGeometry(.018, .006, 16, 32, PI), vm, 0, .03, 0); ima.add(arco, malha(new THREE.BoxGeometry(.012, .03, .012), vm, -.018, .015, 0), malha(new THREE.BoxGeometry(.012, .03, .012), vm, .018, .015, 0), malha(new THREE.BoxGeometry(.012, .006, .012), pm, -.018, -.003, 0), malha(new THREE.BoxGeometry(.012, .006, .012), pm, .018, -.003, 0));
    ima.position.set(.15, .003, .05); K.add(ima);
    const mix = [new THREE.Color("#b9a44a"), new THREE.Color("#ff7a1a"), new THREE.Color("#2b2a28")];
    return comAnims(K, t => { const k = ciclo(t, 10), q = entre(k, .15, .5), f = entre(k, .55, .85), c = mix[0].clone().lerp(mix[1], q).lerp(mix[2], f);
      tubo.camadas([[0, .016, "#" + c.getHexString(), .97]]); fogo(k < .55); }, { vista: [.6, .45, 1] }); }
};

/* ---------- as situações ---------- */
/* sp: [rótulo, cor, quantidade, arranjo "junto" (sólido/compacto) | "solto"] · esquema simplificado */
const SP = {
  Fe: ["Fe", "#9aa3ab"], O2: ["O₂", "#e5484d"], H2O: ["H₂O", "#4aa3df"], ferrugem: ["Fe₂O₃·xH₂O", "#a0522d"], sac: ["C₁₂H₂₂O₁₁", "#f4f1e6"], lact: ["lactose", "#efe9d3"],
  lat: ["ác. lático", "#e9d27a"], bic: ["NaHCO₃", "#ffffff"], cit: ["ác. cítrico", "#ffe08a"], citr: ["citrato de Na", "#ffd2a6"], CO2: ["CO₂", "#8f9aa5"], Na: ["Na⁺", "#b18cf2"], Cl: ["Cl⁻", "#55c271"],
  areia: ["SiO₂ (areia)", "#d9be8c"], amido: ["amido", "#f2e3b3"], prot: ["proteínas", "#f6c08a"], maillard: ["prod. de Maillard", "#9b5a2b"], naf: ["C₁₀H₈", "#f5f5f5"], kno3: ["KNO₃", "#e8eef5"],
  C: ["C", "#3a3a3a"], S: ["S", "#f2d03b"], N2: ["N₂", "#4c6fdc"], K2S: ["K₂S", "#c9a86a"], vidro: ["SiO₂ (vidro)", "#cfe9f3"], glic: ["C₆H₁₂O₆", "#f5d3e8"], FeS: ["FeS", "#2b2a28"]
};
export const FQ = [
  { id: "prego", n: "Prego enferrujando", r: "q", cena: "prego",
    ve: "Um prego fica dias numa água com ar. Outro, igual, fica seco ao lado.",
    exp: "O ferro reage com o oxigênio e a água e forma óxido de ferro hidratado (a ferrugem): outra substância, castanha e quebradiça, que não volta a ser ferro sozinha.",
    ev: ["cor nova (castanho-alaranjado)", "sólido novo, quebradiço", "o prego seco quase não muda"], antes: [["Fe", 6, "junto"], ["O2", 3], ["H2O", 3]], depois: [["ferrugem", 4, "junto"]] },
  { id: "cafe", n: "Açúcar dissolvendo no café", r: "f", cena: "cafe",
    ve: "O cubo de açúcar cai no café quente e some depois de mexer.",
    exp: "Dissolução: as moléculas de sacarose se espalham entre as de água, mas continuam sendo sacarose (o café fica doce). Se a água evaporar, o açúcar volta a aparecer.",
    ev: ["o gosto doce continua: é o mesmo açúcar", "nenhum gás, cor ou cheiro novo"], antes: [["sac", 6, "junto"], ["H2O", 6]], depois: [["sac", 6], ["H2O", 6]] },
  { id: "leite", n: "Leite azedando", r: "q", cena: "leite",
    ve: "O leite fica alguns dias fora da geladeira: o cheiro muda e aparecem grumos.",
    exp: "Bactérias transformam a lactose em ácido lático (substância nova, de gosto azedo); com a acidez, a caseína (proteína) coagula e o leite talha.",
    ev: ["cheiro e gosto novos (azedo)", "formação de grumos (coagulação)"], antes: [["lact", 3], ["H2O", 5]], depois: [["lat", 6], ["H2O", 5]] },
  { id: "agua", n: "Água fervendo", r: "f", cena: "agua",
    ve: "A água é aquecida até ferver: sobem bolhas grandes e sai vapor.",
    exp: "Vaporização (ebulição): as bolhas são de vapor de água, não de um gás novo. Ao esfriar numa superfície, o vapor volta a ser água líquida.",
    ev: ["as bolhas são vapor de água", "condensando, volta a ser água"], antes: [["H2O", 8, "junto"]], depois: [["H2O", 8]] },
  { id: "efervescente", n: "Comprimido efervescente na água", r: "q", cena: "efervescente",
    ve: "Um comprimido é posto na água e solta muitas bolhas até sumir.",
    exp: "Na água, o bicarbonato de sódio reage com o ácido cítrico do comprimido: formam-se citrato de sódio, água e gás carbônico (CO₂), um gás que não existia antes.",
    ev: ["gás novo (bolhas de CO₂)", "o sólido não volta a se formar"], antes: [["bic", 3, "junto"], ["cit", 1, "junto"], ["H2O", 4]], depois: [["citr", 1], ["H2O", 5], ["CO2", 3]] },
  { id: "saleareia", n: "Sal e areia separados por dissolução, filtração e evaporação", r: "f", cena: "saleareia",
    ve: "Água é posta na mistura de sal e areia, que depois é filtrada; o líquido que passa é aquecido até secar.",
    exp: "Dissolver, filtrar e evaporar são operações físicas: no fim, o sal e a areia são as mesmas substâncias do começo. (Existem separações que usam reações químicas, como precipitar um íon, mas não é o caso aqui.)",
    ev: ["areia retida no papel, sem mudar", "o sal volta a aparecer quando a água evapora"], antes: [["areia", 4, "junto"], ["Na", 3], ["Cl", 3], ["H2O", 4]], depois: [["areia", 4, "junto"], ["Na", 3, "junto"], ["Cl", 3, "junto"], ["H2O", 4]] },
  { id: "bolo", n: "Bolo assando", r: "q", cena: "bolo",
    ve: "A massa crua vai ao forno: cresce, fica dourada e cheirosa.",
    exp: "O fermento químico libera CO₂, que faz a massa crescer, e na superfície açúcares e proteínas reagem (reação de Maillard), formando substâncias de cor e aroma novos. O bolo não volta a ser massa crua.",
    ev: ["gás novo (CO₂) faz crescer", "cor e aroma novos", "irreversível"], antes: [["amido", 3, "junto"], ["prot", 2, "junto"], ["bic", 2, "junto"], ["H2O", 3]], depois: [["maillard", 3, "junto"], ["amido", 2, "junto"], ["CO2", 3], ["H2O", 3]] },
  { id: "naftalina", n: "Naftalina sumindo no armário", r: "f", cena: "naftalina",
    ve: "As bolinhas brancas diminuem com as semanas e o armário fica com o cheiro delas.",
    exp: "Sublimação: o naftaleno passa direto de sólido a gás. O cheiro no armário é o próprio naftaleno no ar: mesma substância, outro estado físico.",
    ev: ["o cheiro é o da própria naftalina", "nenhuma substância nova"], antes: [["naf", 6, "junto"]], depois: [["naf", 6]] },
  { id: "fogos", n: "Fogos de artifício", r: "q", cena: "fogos",
    ve: "O pavio é aceso, o rojão sobe e explode em luzes coloridas e fumaça.",
    exp: "Combustão da pólvora (nitrato de potássio, carvão e enxofre): formam-se gases novos e sólidos, com liberação de luz, calor e som. As cores vêm de sais metálicos aquecidos. Só na simulação: nunca manipule fogos.",
    ev: ["luz e calor", "fumaça e gases novos", "irreversível"], antes: [["kno3", 2, "junto"], ["C", 3, "junto"], ["S", 1, "junto"]], depois: [["K2S", 1, "junto"], ["N2", 1], ["CO2", 3]] },
  { id: "vidro", n: "Vidro quebrando", r: "f", cena: "vidro",
    ve: "Uma placa de vidro cai e se parte em cacos.",
    exp: "Muda só a forma: cada caco continua sendo vidro, com a mesma composição. É um fenômeno físico, mesmo não sendo reversível na prática (irreversível não quer dizer químico).",
    ev: ["os cacos são do mesmo vidro", "nenhuma substância nova"], antes: [["vidro", 8, "junto"]], depois: [["vidro", 8, "junto"]], discutir: "Irreversível não é sinônimo de químico: o que decide é se surgem substâncias novas." },
  { id: "fotossintese", n: "Fotossíntese", r: "q", cena: "fotossintese",
    ve: "Uma planta aquática fica na água sob a luz e solta bolhinhas pelas folhas.",
    exp: "Com a energia da luz, a planta transforma gás carbônico e água em glicose e oxigênio: as bolhinhas são de O₂, uma substância que não estava ali como gás.",
    ev: ["gás novo (O₂) nas folhas", "só acontece com luz"], antes: [["CO2", 6], ["H2O", 6]], depois: [["glic", 1, "junto"], ["O2", 6]] },
  { id: "ferroenxofre", n: "Ferro e enxofre aquecidos", r: "q", cena: "ferroenxofre",
    ve: "Limalha de ferro e enxofre em pó são aquecidos num tubo: a mistura brilha e vira um sólido preto.",
    exp: "Forma-se sulfeto de ferro(II), FeS: uma substância nova. Antes, o ímã separava o ferro da mistura; depois da reação, já não separa. Só na simulação: o aquecimento libera gases tóxicos (SO₂).",
    ev: ["brilho e calor durante a reação", "sólido novo, preto", "o ímã já não separa o ferro"], antes: [["Fe", 5, "junto"], ["S", 5, "junto"]], depois: [["FeS", 5, "junto"]] }
];

/* quadro de partículas: antes → depois */
function grupo(lista){
  return `<div class="fq-pt">${lista.map(([k, n, arr]) => { const [rot, cor] = SP[k]; return `<div class="fq-sp ${arr === "junto" ? "junto" : "solto"}" title="${rot}">${Array.from({ length: n }, (_, i) => `<i style="--c:${cor};--d:${(i * .37) % 1.6}s"></i>`).join("")}<b>${rot}</b></div>`; }).join("")}</div>`;
}
export function quadroParticulas(it){
  const mesmo = it.r === "f";
  return `<div class="fq-quadro" role="img" aria-label="Partículas antes: ${it.antes.map(a => SP[a[0]][0]).join(", ")}. Depois: ${it.depois.map(a => SP[a[0]][0]).join(", ")}.">
    <div><span class="fq-q">Antes</span>${grupo(it.antes)}</div><div class="fq-seta" aria-hidden="true">→</div><div><span class="fq-q">Depois</span>${grupo(it.depois)}</div></div>
    <p class="dica">${mesmo ? "🔁 Mesmas substâncias antes e depois: muda o arranjo ou o estado das partículas." : "✨ Aparecem substâncias novas: os átomos se reorganizam em outras combinações."} Esquema simplificado.</p>`;
}
