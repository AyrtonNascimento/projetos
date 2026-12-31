/* Ludo das Ligações Químicas · cenas 3D animadas (Etapa 3), parte 2
   Água e ligações de hidrogênio, interações intermoleculares, gelo, DNA, redes covalentes, grafeno,
   CO₂ e o infravermelho, orbitais moleculares, hibridização, magnetismo, energia de ligação,
   condutividade, dissolução e misturas. No fim, o registro: que cena aparece em cada módulo e em cada ferramenta. */
import { THREE, cor, RAIO, mat, matNovo, E_VAL, bola, cil, ligar, rotulo, suave, faixa, semente, V, montarCena } from "./palco3d.js";
import { cAtomo, cIons, parIonico, cCristal, cCompartilhar, cMetal, cMol, ESPECIES } from "./cenas3d.js";
import { figura } from "./figuras.js";

/* ---------- a molécula de água ---------- */
const H1 = V(0.79, -0.61, 0).normalize(), H2 = V(-0.79, -0.61, 0).normalize(), OH = 0.96;
const mO = () => mat(cor("O")), mH = () => mat(cor("H")), mLig = () => mat(0xdfe5f0);
export function agua(esc = 1){
  const g = new THREE.Group(), O = bola(0.3 * esc, mO()), h1 = bola(0.19 * esc, mH()), h2 = bola(0.19 * esc, mH());
  h1.position.copy(H1).multiplyScalar(OH * esc); h2.position.copy(H2).multiplyScalar(OH * esc);
  const l1 = cil(0.07 * esc, mLig()), l2 = cil(0.07 * esc, mLig()); ligar(l1, V(), h1.position); ligar(l2, V(), h2.position);
  g.add(O, h1, h2, l1, l2); g.userData = { O, h1, h2 }; return g;
}
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
function orientar(g, a1, a2){
  const e1 = H1.clone().add(H2).normalize(), e2 = H1.clone().sub(H2).normalize(), e3 = V().crossVectors(e1, e2);
  const f1 = a1.clone().add(a2).normalize(), f2 = a1.clone().sub(a2).normalize(), f3 = V().crossVectors(f1, f2);
  _m1.makeBasis(e1, e2, e3); _m2.makeBasis(f1, f2, f3); g.quaternion.setFromRotationMatrix(_m2.multiply(_m1.transpose()));
}
const perp = u => { const p = V().crossVectors(u, V(0, 0, 1)); if (p.lengthSq() < 1e-4) p.crossVectors(u, V(0, 1, 0)); return p.normalize(); };
const segundoH = d => { const p = perp(d); return d.clone().multiplyScalar(-0.25).addScaledVector(p, 0.968).normalize(); };
function orientarBis(g, d){ const p = perp(d), c = Math.cos(0.912), s = Math.sin(0.912); orientar(g, d.clone().multiplyScalar(c).addScaledVector(p, s), d.clone().multiplyScalar(c).addScaledVector(p, -s)); }
const local = (g, m, v) => g.worldToLocal(m.getWorldPosition(v));
function ponte(g, n = 6){ const m = matNovo(0x37d5ff, 1, 0.5), p = new THREE.Group(); for (let i = 0; i < n; i++) p.add(bola(0.045, m)); g.add(p); p.userData.m = m; return p; }
function ligarPonte(p, a, b){ const n = p.children.length; p.children.forEach((s, i) => s.position.lerpVectors(a, b, (i + 0.5) / n)); }
const jitter = (q0, t, f, amp) => new THREE.Quaternion().setFromEuler(new THREE.Euler(amp * Math.sin(t * 2.1 + f), amp * Math.sin(t * 1.7 + f * 2), amp * Math.cos(t * 1.9 + f))).premultiply(q0);

/* água líquida e vapor: cinco moléculas em arranjo tetraédrico */
export function cAgua(P, { vapor = false } = {}){
  const g = new THREE.Group(); P.add(g);
  const T = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(a => V(...a).normalize()), Dd = 2.75;
  const c = agua(); orientar(c, T[0], T[1]); g.add(c);
  const viz = T.map((d, i) => { const w = agua(); w.position.copy(d).multiplyScalar(Dd); g.add(w);
    if (i === 0) orientar(w, T[1].clone().negate(), T[2].clone().negate()); else if (i === 1) orientar(w, T[2].clone().negate(), T[3].clone().negate());
    else if (i === 2) orientar(w, T[2].clone().negate(), T[0].clone().negate()); else orientar(w, T[3].clone().negate(), T[1].clone().negate()); return w; });
  const mols = [c, ...viz].map((w, i) => ({ w, b: w.position.clone(), q0: w.quaternion.clone(), f: i * 1.3, dir: i ? T[i - 1].clone().add(V(0, 0.35, 0)).normalize() : V() }));
  const pontes = [[c.userData.h1, viz[0].userData.O], [c.userData.h2, viz[1].userData.O], [viz[2].userData.h1, c.userData.O], [viz[3].userData.h1, c.userData.O]].map(([h, o]) => ({ h, o, p: ponte(g) }));
  let k = vapor ? 1 : 0, alvo = k;
  const b = P.botao(vapor ? "❄ Esfriar" : "🔥 Ferver", () => { alvo = alvo ? 0 : 1; b.textContent = alvo ? "❄ Esfriar" : "🔥 Ferver"; });
  const a = V(), bb = V();
  return { raio: 4.2, d2: figura("intermoleculares"),
    alt: "Cinco moléculas de água: cada uma com duas ligações O–H (traço cheio) e unidas às vizinhas por ligações de hidrogênio (pontilhado azul).",
    passo(dt, t){
      k += (alvo - k) * Math.min(1, dt * 1.2 || (P.calmo ? 1 : 0));
      mols.forEach((m, i) => { m.w.position.copy(m.b).addScaledVector(m.dir, k * 4.2).add(V(Math.sin(t * 3 + m.f), Math.cos(t * 2.6 + m.f), Math.sin(t * 2.2 + m.f * 2)).multiplyScalar(0.05 + 0.25 * k)); m.w.quaternion.copy(jitter(m.q0, t * (1 + 2 * k), m.f, 0.06 + 0.5 * k)); });
      pontes.forEach(o => { local(g, o.h, a); local(g, o.o, bb); ligarPonte(o.p, a, bb); const d = a.distanceTo(bb); o.p.userData.m.opacity = Math.max(0, Math.min(1, (3.4 - d) / 1.4)); o.p.visible = o.p.userData.m.opacity > 0.02; });
      g.rotation.y = t * 0.12;
      P.legenda(k > 0.5 ? "Vapor: ao ferver, só as ligações de hidrogênio (entre as moléculas) se rompem. As moléculas se afastam, mas cada uma continua sendo H₂O: as ligações O–H ficam inteiras."
        : "Água líquida: um H de uma molécula é atraído por um par isolado do O de outra. É a ligação de hidrogênio (pontilhado azul), bem mais fraca que a ligação O–H de dentro da molécula.");
    } };
}

/* ---------- os quatro tipos de interação ---------- */
function diat(el, d, r){ const g = new THREE.Group(), a = bola(r, mat(cor(el))), b = bola(r, mat(cor(el))); a.position.x = -d / 2; b.position.x = d / 2; const l = cil(0.08, mLig()); ligar(l, a.position, b.position); g.add(a, b, l); g.userData = { a, b }; return g; }
function hcl(){ const g = new THREE.Group(), h = bola(0.3, mH()), c = bola(0.56, mat(cor("Cl"))); h.position.x = -0.65; c.position.x = 0.65; const l = cil(0.08, mLig()); ligar(l, h.position, c.position); g.add(h, c, l);
  const dp = rotulo("δ+", { h: 0.3, fundo: "rgba(190,30,60,.85)" }), dm = rotulo("δ−", { h: 0.3, fundo: "rgba(30,90,190,.85)" }); dp.position.set(-0.65, 0.55, 0); dm.position.set(0.65, 0.8, 0); g.add(dp, dm); g.userData = { h, c }; return g; }
export function cInteracao(P, tipo){
  const g = new THREE.Group(); P.add(g); const a = V(), b = V();
  if (tipo === "london") {
    const ms = [1.2, -1.2].map(y => { const m = diat("I", 1.35, 0.66); m.position.y = y; g.add(m); const nv = bola(1, matNovo(0xb07cff, 0.2)); nv.scale.set(1.9, 1.05, 1.05); nv.material.depthWrite = false; m.add(nv);
      const dm = rotulo("δ−", { h: 0.32, fundo: "rgba(30,90,190,.85)" }), dp = rotulo("δ+", { h: 0.32, fundo: "rgba(190,30,60,.85)" }); m.add(dm, dp); return { m, nv, dm, dp }; });
    return { raio: 3.4, legenda: "Dispersão de London: a nuvem de elétrons do I₂ se desloca por um instante e cria um dipolo; ele induz outro igual na molécula vizinha, e as duas se atraem. Quanto maior a molécula (F₂ → Cl₂ → Br₂ → I₂), maior a nuvem e mais forte a atração: o I₂ é sólido.",
      passo(dt, t){ const s = Math.sin(t * 2.2); ms.forEach(o => { o.nv.position.x = 0.45 * s; const lado = s >= 0 ? 1 : -1; o.dm.position.set(1.9 * lado, 0.75, 0); o.dp.position.set(-1.9 * lado, 0.75, 0); o.dm.visible = o.dp.visible = Math.abs(s) > 0.25; }); g.rotation.y = Math.sin(t * 0.3) * 0.5; } };
  }
  if (tipo === "dipolo") {
    const L = [[-1.6, 1.1, 1], [1.6, 1.1, 1], [-1.6, -1.1, -1], [1.6, -1.1, -1]].map(([x, y, s]) => { const m = hcl(); m.position.set(x, y, 0); if (s < 0) m.rotation.z = Math.PI; g.add(m); return m; });
    const pares = [[L[0].userData.c, L[1].userData.h], [L[0].userData.c, L[2].userData.h], [L[3].userData.c, L[2].userData.h], [L[3].userData.c, L[1].userData.h]].map(([x, y]) => ({ x, y, p: ponte(g, 6) }));
    return { raio: 3.4, legenda: "Dipolo-dipolo: no HCl o Cl puxa o par da ligação e fica δ−; o H fica δ+. As moléculas polares se arrumam com o lado δ+ de uma perto do lado δ− da outra e se atraem (pontilhado).",
      passo(dt, t){ L.forEach((m, i) => { m.rotation.y = 0.12 * Math.sin(t * 1.5 + i); m.position.z = 0.1 * Math.sin(t * 1.2 + i * 2); }); pares.forEach(o => { local(g, o.x, a); local(g, o.y, b); ligarPonte(o.p, a, b); }); g.rotation.y = Math.sin(t * 0.25) * 0.4; } };
  }
  if (tipo === "hidrogenio") {
    const d = agua(), ac = agua(); d.position.set(-1.55, 0, 0); ac.position.set(1.4, 0, 0); orientar(d, V(1, 0, 0), segundoH(V(1, 0, 0))); orientarBis(ac, V(1, 0, 0)); g.add(d, ac);
    const p = ponte(g, 7), lb = rotulo("ligação de hidrogênio", { h: 0.32, fundo: "rgba(20,120,170,.9)" }); g.add(lb);
    const q0 = d.quaternion.clone(), q1 = ac.quaternion.clone();
    return { raio: 3.2, legenda: "Ligação de hidrogênio: o H ligado a um O (ou N, ou F) é atraído pelo par isolado do O de outra molécula. É a mais forte das interações entre moléculas e explica a ebulição alta da água, o gelo que boia e as fitas do DNA.",
      passo(dt, t){ d.quaternion.copy(jitter(q0, t, 0, 0.06)); ac.quaternion.copy(jitter(q1, t, 2, 0.06)); local(g, d.userData.h1, a); local(g, ac.userData.O, b); ligarPonte(p, a, b); lb.position.copy(a).add(b).multiplyScalar(0.5).add(V(0, 0.65, 0)); g.rotation.y = Math.sin(t * 0.3) * 0.6; } };
  }
  /* íon-dipolo: Na⁺ ou Cl⁻ cercado de água */
  const na = tipo === "na", ion = bola(na ? 0.42 : 0.6, mat(cor(na ? "Na" : "Cl"))); ion.add(rotulo(na ? "Na⁺" : "Cl⁻", { h: 0.38 })); g.add(ion);
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(v => V(...v));
  const ws = dirs.map((d, i) => { const w = agua(); w.position.copy(d).multiplyScalar(na ? 2.1 : 2.55); if (na) orientarBis(w, d); else orientar(w, d.clone().negate(), segundoH(d.clone().negate())); g.add(w); return { w, q0: w.quaternion.clone(), b: w.position.clone(), d, f: i }; });
  return { raio: 3.6, legenda: na ? "Íon-dipolo: o Na⁺ atrai o lado negativo da água, o O (δ−). Seis moléculas de água cercam o íon: ele fica hidratado. É o que dissolve o sal."
    : "Íon-dipolo: o Cl⁻ atrai o lado positivo da água, os H (δ+). As moléculas de água cercam o ânion com um H voltado para ele.",
    passo(dt, t){ ws.forEach(o => { o.w.quaternion.copy(jitter(o.q0, t, o.f, 0.08)); o.w.position.copy(o.b).addScaledVector(o.d, 0.06 * Math.sin(t * 2 + o.f)); }); g.rotation.y = t * 0.18; g.rotation.x = Math.sin(t * 0.2) * 0.3; } };
}

/* ---------- gelo: arranjo hexagonal aberto ---------- */
export function cGelo(P){
  const g = new THREE.Group(); P.add(g); const b = 2.0, s3 = Math.sqrt(3), r = semente(3), vs = [], ar = [];
  const a1 = [s3 * b, 0], a2 = [s3 * b / 2, 1.5 * b];
  for (let L = 0; L < 2; L++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const x = i * a1[0] + j * a2[0], z = j * a2[1], y0 = -L * 2.5;
    vs.push({ p: V(x, y0 + 0.3, z), L, i, j, A: true }, { p: V(x, y0 - 0.3, z + b), L, i, j, A: false });
  }
  const idx = (L, i, j, A) => vs.findIndex(v => v.L === L && v.i === i && v.j === j && v.A === A);
  vs.forEach((v, k) => { if (!v.A) return; const { L, i, j } = v; [[i, j], [i, j - 1], [i + 1, j - 1]].forEach(([ii, jj]) => { const q = idx(L, ii, jj, false); if (q >= 0) ar.push([k, q]); }); if (L === 0) { const q = idx(1, i, j, true); if (q >= 0) ar.push([k, q]); } });
  const ctr = vs.reduce((s, v) => s.add(v.p), V()).multiplyScalar(1 / vs.length); vs.forEach(v => { v.p.sub(ctr); v.liq = v.p.clone().multiplyScalar(0.8).add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.4)); v.m = bola(0.3, mO()); g.add(v.m); v.doa = 0; });
  const hs = ar.map(([x, y]) => { const d = vs[x].doa <= vs[y].doa ? x : y, o = d === x ? y : x; vs[d].doa++; const h = bola(0.19, mH()), l = cil(0.07, mLig()); g.add(h, l); return { d, o, h, l, p: ponte(g, 5) }; });
  let k = 0, alvo = 0; const bt = P.botao("🌡 Derreter", () => { alvo = alvo ? 0 : 1; bt.textContent = alvo ? "❄ Congelar" : "🌡 Derreter"; });
  const u = V(), pa = V(), pb = V();
  return { raio: 6.2, alt: "Gelo: moléculas de água presas pelas ligações de hidrogênio num arranjo hexagonal aberto, com espaços vazios.",
    passo(dt, t){
      k += (alvo - k) * Math.min(1, dt * 1.2 || (P.calmo ? 1 : 0));
      vs.forEach((v, i) => { v.m.position.lerpVectors(v.p, v.liq, k).add(V(Math.sin(t * 3 + i), Math.cos(t * 2.7 + i), Math.sin(t * 2.3 + i * 2)).multiplyScalar(0.03 + 0.14 * k)); });
      hs.forEach(o => { pa.copy(vs[o.d].m.position); pb.copy(vs[o.o].m.position); u.subVectors(pb, pa).normalize(); o.h.position.copy(pa).addScaledVector(u, OH); ligar(o.l, pa, o.h.position);
        ligarPonte(o.p, o.h.position, pb); const d = pa.distanceTo(pb), op = Math.max(0, Math.min(1, (2.7 - d) / 0.8)); o.p.userData.m.opacity = k > 0.1 ? op : 1; o.p.visible = o.p.userData.m.opacity > 0.03; });
      g.rotation.y = t * 0.1;
      P.legenda(k > 0.5 ? "Derretendo: parte das ligações de hidrogênio se rompe, o arranjo hexagonal desmonta e as moléculas ocupam os espaços vazios. A água líquida (1,00 g/cm³) fica mais densa que o gelo, e o gelo boia."
        : "Gelo: cada molécula faz ligações de hidrogênio com as vizinhas (pontilhado) num arranjo hexagonal aberto, com espaços vazios. Por isso o gelo (0,92 g/cm³) é menos denso que a água líquida e boia.");
    } };
}

/* ---------- DNA: as duas fitas unidas por ligações de hidrogênio ---------- */
export function cDNA(P){
  const g = new THREE.Group(); P.add(g); const R = 2.1, seq = ["AT", "GC", "CG", "TA", "GC", "AT", "CG", "GC"], CB = { A: 0xe5463d, T: 0xead14a, G: 0x45d16e, C: 0x3f74e6 }, NH = { A: 2, T: 2, G: 3, C: 3 };
  const box = new THREE.BoxGeometry(1, 1, 1), bp = seq.map((par, k) => {
    const th = k * 36 * Math.PI / 180, y = (k - 3.5) * 0.95, rad = V(Math.cos(th), 0, Math.sin(th)), tan = V(-Math.sin(th), 0, Math.cos(th));
    const s1 = bola(0.26, mat(0xf28c28)), s2 = bola(0.26, mat(0x6d8cff)), b1 = new THREE.Mesh(box, mat(CB[par[0]])), b2 = new THREE.Mesh(box, mat(CB[par[1]]));
    const l1 = rotulo(par[0], { h: 0.32 }), l2 = rotulo(par[1], { h: 0.32 }); g.add(s1, s2, b1, b2, l1, l2);
    const pts = Array.from({ length: NH[par[0]] }, () => ponte(g, 4));
    return { th, y, rad, tan, s1, s2, b1, b2, l1, l2, pts, n: NH[par[0]] };
  });
  const fitas = [0, 1].map(() => bp.slice(1).map(() => { const c = cil(0.09, mat(0xc9d2e6)); g.add(c); return c; }));
  let k = 0, alvo = 0; const bt = P.botao("🧬 Separar as fitas (PCR)", () => { alvo = alvo ? 0 : 1; bt.textContent = alvo ? "🔗 Juntar as fitas" : "🧬 Separar as fitas (PCR)"; });
  const gap = 0.7, p1 = V(), p2 = V(), e1 = V(), e2 = V();
  return { raio: 5, alt: "Trecho da dupla-hélice do DNA com 8 pares de bases. A e T se unem por 2 ligações de hidrogênio; G e C, por 3.",
    passo(dt, t){
      k += (alvo - k) * Math.min(1, dt * 1.2 || (P.calmo ? 1 : 0));
      bp.forEach(o => {
        const Rk = R + 1.8 * k, c = V(0, o.y, 0);
        p1.copy(o.rad).multiplyScalar(Rk).add(c); p2.copy(o.rad).multiplyScalar(-Rk).add(c); o.s1.position.copy(p1); o.s2.position.copy(p2);
        const L = Rk - gap / 2 - 0.2;
        [[o.b1, 1, o.l1], [o.b2, -1, o.l2]].forEach(([m, s, lb]) => { m.position.copy(o.rad).multiplyScalar(s * (Rk - 0.2 - L / 2)).add(c); m.scale.set(L, 0.16, 0.5); m.rotation.set(0, -o.th, 0); lb.position.copy(m.position).add(V(0, 0.3, 0)); });
        o.pts.forEach((p, i) => { const off = (i - (o.n - 1) / 2) * 0.16; e1.copy(o.rad).multiplyScalar(Rk - 0.2 - L).add(c).addScaledVector(o.tan, off); e2.copy(o.rad).multiplyScalar(-(Rk - 0.2 - L)).add(c).addScaledVector(o.tan, off); ligarPonte(p, e1, e2); p.userData.m.opacity = 1 - k; p.visible = k < 0.9; });
      });
      fitas[0].forEach((c, i) => ligar(c, bp[i].s1.position, bp[i + 1].s1.position)); fitas[1].forEach((c, i) => ligar(c, bp[i].s2.position, bp[i + 1].s2.position));
      g.rotation.y = t * 0.25;
      P.legenda(k > 0.5 ? "Fitas separadas: no PCR, o aquecimento (cerca de 95 °C) rompe as ligações de hidrogênio entre as bases e as fitas se soltam, sem romper as ligações covalentes de cada fita. Depois, cada fita serve de molde para uma cópia."
        : "DNA: as duas fitas ficam unidas por ligações de hidrogênio entre as bases (pontilhado azul): 2 entre A e T, 3 entre G e C.");
    } };
}

/* ---------- redes covalentes: silício, diamante e quartzo ---------- */
export function cRede(P, tipo = "silicio"){
  const g = new THREE.Group(); P.add(g); const a = 3.1, dl = a * Math.sqrt(3) / 4, base = [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]], at = [];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) base.forEach(b => [0, 0.25].forEach(s => { const p = V(i + b[0] + s, j + b[1] + s, k + b[2] + s).multiplyScalar(a); if (!at.some(q => q.distanceTo(p) < 0.1)) at.push(p); }));
  [[2, 2, 2], [2, 0, 0], [0, 2, 0], [0, 0, 2], [2, 2, 0], [2, 0, 2], [0, 2, 2], [2, 1, 1], [1, 2, 1], [1, 1, 2], [2, 0.5, 0.5], [0.5, 2, 0.5], [0.5, 0.5, 2], [2, 1.5, 1.5], [1.5, 2, 1.5], [1.5, 1.5, 2], [2, 0.5, 1.5], [2, 1.5, 0.5], [0.5, 2, 1.5], [1.5, 2, 0.5], [0.5, 1.5, 2], [1.5, 0.5, 2]].forEach(f => { const p = V(...f).multiplyScalar(a); if (!at.some(q => q.distanceTo(p) < 0.1)) at.push(p); });
  const ctr = V(a, a, a); at.forEach(p => p.sub(ctr));
  const el = tipo === "diamante" ? "C" : "Si", ms = at.map(p => { const m = bola(tipo === "diamante" ? 0.3 : 0.36, mat(cor(el))); m.position.copy(p); g.add(m); return m; });
  const lg = []; for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) if (Math.abs(at[i].distanceTo(at[j]) - dl) < 0.12) lg.push([i, j]);
  lg.forEach(([i, j]) => { if (tipo === "quartzo") { const mid = V().addVectors(at[i], at[j]).multiplyScalar(0.5), o = bola(0.24, mat(cor("O"))); o.position.copy(mid); g.add(o); [at[i], at[j]].forEach(p => { const c = cil(0.07, mat(0xd8dde8)); ligar(c, p, mid); g.add(c); }); }
    else { const c = cil(0.08, mat(0xd8dde8)); ligar(c, at[i], at[j]); g.add(c); } });
  let dop = null; const ext = bola(0.12, E_VAL), lac = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 24), mat(0xffffff, 1, 0.6)); ext.visible = lac.visible = false; g.add(ext, lac);
  const ic = at.reduce((m, p, i) => p.length() < at[m].length() ? i : m, 0), corIc = ms[ic].material;
  if (tipo === "silicio") {
    const bP = P.botao("🟠 Dopar com fósforo", () => { dop = dop === "P" ? null : "P"; bP.setAttribute("aria-pressed", String(dop === "P")); bB.setAttribute("aria-pressed", String(dop === "B")); });
    const bB = P.botao("🟣 Dopar com boro", () => { dop = dop === "B" ? null : "B"; bP.setAttribute("aria-pressed", String(dop === "P")); bB.setAttribute("aria-pressed", String(dop === "B")); });
    bP.setAttribute("aria-pressed", "false"); bB.setAttribute("aria-pressed", "false");
  }
  const TXT = { silicio: "Silício: cada átomo faz 4 ligações covalentes com os vizinhos, em tetraedro, e forma uma rede covalente. Quase todos os elétrons ficam presos nas ligações: conduz pouco (semicondutor).",
    diamante: "Diamante: rede covalente de carbono. Cada C faz 4 ligações fortes em tetraedro, sem elétrons livres: é o material natural mais duro e não conduz eletricidade.",
    quartzo: "Quartzo (SiO₂): rede covalente em que cada Si se liga a 4 O e cada O a 2 Si. Dura, funde acima de 1 600 °C e não conduz." };
  return { raio: 4.6, legenda: TXT[tipo], alt: TXT[tipo],
    passo(dt, t){
      g.rotation.y = t * 0.15; g.rotation.x = 0.25;
      ms[ic].material = dop === "P" ? mat(cor("P")) : dop === "B" ? mat(0xc86bff) : corIc;
      const w = V(Math.sin(t * 0.9) * 2.4, Math.sin(t * 1.3) * 2, Math.cos(t * 0.7) * 2.4);
      ext.visible = dop === "P"; lac.visible = dop === "B"; ext.position.copy(w); lac.position.copy(w); lac.rotation.y = t;
      if (tipo === "silicio") P.legenda(dop === "P" ? "Dopagem com fósforo (5 elétrons de valência): sobra 1 elétron, que fica livre para andar pela rede (rosa). O silício passa a conduzir: semicondutor tipo n."
        : dop === "B" ? "Dopagem com boro (3 elétrons de valência): falta 1 elétron numa ligação. Essa lacuna (anel branco) se move pela rede como uma carga positiva: semicondutor tipo p. Juntando os dois tipos se fazem os chips e as placas solares." : TXT.silicio);
    } };
}

/* ---------- grafeno e grafite ---------- */
export function cGrafeno(P, { camadas = 1 } = {}){
  const g = new THREE.Group(); P.add(g); const b = 0.9, s3 = Math.sqrt(3), lim = camadas > 1 ? 3.6 : 4.8, cams = [];
  for (let L = 0; L < camadas; L++) {
    const at = [], off = L % 2 ? b : 0;
    for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const x = i * s3 * b + j * s3 * b / 2, z = j * 1.5 * b; [[x, z], [x, z + b]].forEach(([xx, zz]) => { zz += off; if (Math.hypot(xx, zz) < lim) at.push(V(xx, (L - (camadas - 1) / 2) * 1.7, zz)); }); }
    const ms = at.map(p => { const m = bola(0.2, mat(0x50566a)); m.position.copy(p); g.add(m); return m; }), lg = [];
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) if (Math.abs(at[i].distanceTo(at[j]) - b) < 0.05) { const c = cil(0.05, mat(0xc9d2e6)); g.add(c); lg.push([i, j, c]); }
    const r = semente(L + 2), els = camadas > 1 ? Array.from({ length: 6 }, () => { const e = bola(0.1, E_VAL); g.add(e); return { e, x: (r() * 2 - 1) * lim, z: (r() * 2 - 1) * lim * 0.6, y: (L - (camadas - 1) / 2) * 1.7 + 0.25 }; }) : [];
    cams.push({ at, ms, lg, els });
  }
  const leg = camadas > 1 ? "Grafite: camadas de carbono em hexágonos, empilhadas e presas por forças fracas (por isso o lápis risca). Em cada camada, um elétron de cada C fica livre para andar: o grafite conduz eletricidade ao longo das camadas."
    : "Grafeno: uma única camada de átomos de carbono em hexágonos, com um átomo de espessura. Cada C faz 3 ligações e deixa um elétron livre para andar na folha: é muito resistente, flexível e conduz.";
  return { raio: camadas > 1 ? 4.6 : 5.2, legenda: leg, alt: leg,
    passo(dt, t){
      cams.forEach(c => {
        if (camadas === 1) { c.ms.forEach((m, i) => { const p = c.at[i]; m.position.set(p.x, 0.22 * Math.sin(p.x * 0.8 + t * 1.6) + 0.15 * Math.cos(p.z * 0.9 + t), p.z); }); }
        c.lg.forEach(([i, j, cc]) => ligar(cc, c.ms[i].position, c.ms[j].position));
        c.els.forEach(o => { o.x += dt * 1.2; if (o.x > lim) o.x = -lim; o.e.position.set(o.x, o.y, o.z); });
      });
      g.rotation.x = camadas > 1 ? 0.35 : 0.55; g.rotation.y = t * 0.1;
    } };
}

/* ---------- CO₂ e o infravermelho (efeito estufa) ---------- */
export function cCO2IR(P){
  const g = new THREE.Group(); P.add(g); const C = bola(0.4, mat(cor("C"))), O1 = bola(0.38, mat(cor("O"))), O2 = bola(0.38, mat(cor("O")));
  g.add(C, O1, O2); [C, O1, O2].forEach((m, i) => m.add(rotulo(["C", "O", "O"][i], { h: 0.3 })));
  const lg = [0, 1, 2, 3].map(() => { const c = cil(0.06, mLig()); g.add(c); return c; });
  const onda = Array.from({ length: 34 }, () => { const s = bola(0.07, mat(0xff5050, 1, 0.6)); g.add(s); return s; });
  let modo = 1; const TXT = ["Estiramento simétrico: os dois O se afastam e voltam juntos. A molécula continua sem dipolo e não absorve o infravermelho: a onda passa direto.",
    "Estiramento assimétrico: um O se aproxima enquanto o outro se afasta. Aparece um dipolo que vai e volta, e a molécula absorve o infravermelho (a onda some ao chegar). É assim que o CO₂ aquece a atmosfera: efeito estufa.",
    "Dobramento: a molécula se curva para os lados. Também cria um dipolo que oscila e absorve o infravermelho."];
  const bts = ["↔ Simétrico", "⇄ Assimétrico", "⌒ Dobramento"].map((r, i) => { const b = P.botao(r, () => { modo = i; bts.forEach((x, j) => x.setAttribute("aria-pressed", String(j === i))); }); b.setAttribute("aria-pressed", String(i === modo)); return b; });
  const a = V(), b2 = V(), off = V(0, 0.09, 0);
  return { raio: 4.6, alt: "A molécula de CO₂ vibrando de três jeitos e uma onda de infravermelho chegando. Dois desses modos absorvem o infravermelho.",
    passo(dt, t){
      const A = 0.2, s = Math.sin(t * 7);
      if (modo === 0) { C.position.set(0, 0, 0); O1.position.set(-1.16 - A * s, 0, 0); O2.position.set(1.16 + A * s, 0, 0); }
      else if (modo === 1) { C.position.set(A * s, 0, 0); O1.position.set(-1.16 - A * s * 0.5, 0, 0); O2.position.set(1.16 - A * s * 0.5, 0, 0); }
      else { C.position.set(0, A * s, 0); O1.position.set(-1.16, -A * s * 0.6, 0); O2.position.set(1.16, -A * s * 0.6, 0); }
      [[O1, C, 1], [O1, C, -1], [C, O2, 1], [C, O2, -1]].forEach(([x, y, sg], i) => { a.copy(x.position).addScaledVector(off, sg); b2.copy(y.position).addScaledVector(off, sg); ligar(lg[i], a, b2); });
      const xc = -9 + ((t * 3) % 13), absorve = modo > 0;
      onda.forEach((o, i) => { const x = xc - 2 + i * 0.12; o.position.set(x, 0.35 * Math.sin(5 * x - t * 9), 0); o.visible = !(absorve && x > -1.3) && x < 5; });
      g.rotation.y = Math.sin(t * 0.3) * 0.5;
      P.legenda(TXT[modo]);
    } };
}

/* ---------- diagrama de orbitais moleculares ---------- */
const NIV = { o2: [["σ2s", 0, 1, 2], ["σ*2s", 1, 1, 2], ["σ2p", 2.3, 1, 2], ["π2p", 3.1, 2, 4], ["π*2p", 4.3, 2, 2], ["σ*2p", 5.5, 1, 0]],
  n2: [["σ2s", 0, 1, 2], ["σ*2s", 1, 1, 2], ["π2p", 2.3, 2, 4], ["σ2p", 3.1, 1, 2], ["π*2p", 4.3, 2, 0], ["σ*2p", 5.5, 1, 0]],
  h2: [["σ1s", 0, 1, 2], ["σ*1s", 1.8, 1, 0]], he2: [["σ1s", 0, 1, 2], ["σ*1s", 1.8, 1, 2]] };
export function cMO(P, sp){
  const g = new THREE.Group(); P.add(g); const N = NIV[sp], meio = N[N.length - 1][1] / 2, seta = [], box = new THREE.BoxGeometry(1.5, 0.07, 0.4);
  const cone = new THREE.ConeGeometry(0.11, 0.24, 12), haste = new THREE.CylinderGeometry(0.035, 0.035, 0.36, 8);
  N.forEach(([nome, y, deg, n], li) => {
    const xs = deg === 1 ? [0] : [-0.95, 0.95], anti = nome.includes("*");
    xs.forEach(x => { const m = new THREE.Mesh(box, mat(anti ? 0xff7a59 : 0x37d5ff)); m.position.set(x, y - meio, 0); g.add(m); });
    const lb = rotulo(nome, { h: 0.34 }); lb.position.set(-2.7, y - meio, 0); g.add(lb);
    const occ = xs.map(() => 0); for (let e = 0; e < n; e++) { const o = e < xs.length ? e : e - xs.length; occ[o]++; const up = e < xs.length;
      const s = new THREE.Group(); s.add(new THREE.Mesh(haste, mat(0xff2f8e, 1, 0.4))); const c = new THREE.Mesh(cone, mat(0xff2f8e, 1, 0.4)); c.position.y = 0.24; s.add(c); if (!up) s.rotation.z = Math.PI;
      s.userData = { x: xs[o] + (up ? -0.2 : 0.2), y: y - meio + 0.3 }; g.add(s); seta.push(s); }
    N[li].occ = occ;
  });
  const lig = N.filter(l => !l[0].includes("*")).reduce((s, l) => s + l[3], 0), ant = N.filter(l => l[0].includes("*")).reduce((s, l) => s + l[3], 0), ordem = (lig - ant) / 2;
  const sol = N.some(l => l.occ.some(o => o === 1)), F = { o2: "O₂", n2: "N₂", h2: "H₂", he2: "He₂" }[sp];
  const fim = 0.45 * seta.length + 0.8;
  const final = `${F}: ${lig} elétrons em orbitais ligantes (azul) e ${ant} em antiligantes (laranja, com *). Ordem de ligação = (${lig} − ${ant}) ÷ 2 = ${String(ordem).replace(".", ",")}. ` +
    (ordem === 0 ? "Ordem zero: o He₂ não existe." : sol ? `Há elétrons desemparelhados no π*2p: o ${F} é paramagnético (atraído por um ímã).` : `Todos os elétrons estão emparelhados: o ${F} é diamagnético.`);
  return { fim, raio: meio + 1.6, d2: sp === "o2" ? figura("avancado") : null, alt: final,
    passo(dt, t){
      seta.forEach((s, i) => { const u = faixa(t, i * 0.45, i * 0.45 + 0.4); s.visible = u > 0; s.position.set(s.userData.x, s.userData.y + 1.4 * (1 - u), 0); });
      g.rotation.y = Math.sin(t * 0.3) * 0.35;
      P.legenda(t < fim ? `Preenchendo os orbitais moleculares do ${F} de baixo para cima, um elétron por vez (nos orbitais de mesma energia, primeiro um em cada, depois os pares)…` : final);
    } };
}

/* ---------- hibridização ---------- */
const HIB = {
  sp3: { c: "C", lig: "H", dirs: [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]], sobra: [], f: "CH₄", txt: "O s e os 3 p se combinam em 4 orbitais sp³ iguais, apontando para os vértices de um tetraedro (109,5°)." },
  sp2: { c: "B", lig: "F", dirs: [[1, 0, 0], [-0.5, 0.866, 0], [-0.5, -0.866, 0]], sobra: [[0, 0, 1]], f: "BF₃", txt: "O s e 2 p se combinam em 3 orbitais sp², num plano, a 120°. Sobra 1 orbital p (azul), perpendicular ao plano: vazio no BF₃; no C₂H₄ é ele que faz a ligação π." },
  sp: { c: "Be", lig: "Cl", dirs: [[1, 0, 0], [-1, 0, 0]], sobra: [[0, 1, 0], [0, 0, 1]], f: "BeCl₂", txt: "O s e 1 p se combinam em 2 orbitais sp, em linha (180°). Sobram 2 orbitais p (azul): vazios no BeCl₂; no CO₂, no C₂H₂ e no HCN eles fazem as duas ligações π." } };
export function cHibrido(P, tipo){
  const H = HIB[tipo], g = new THREE.Group(); P.add(g); const Z = V(0, 0, 1);
  const lobo = (d, c, k = 1) => { const l = new THREE.Group(), m = matNovo(c, 0.55), big = bola(1, m), peq = bola(1, m); big.scale.set(0.36, 0.36, 0.95); big.position.z = 0.85; peq.scale.set(0.2, 0.2, 0.3); peq.position.z = -0.25; l.add(big, peq); l.quaternion.setFromUnitVectors(Z, d.clone().normalize()); l.userData.m = m; g.add(l); return l; };
  const halter = (d, c) => { const l = new THREE.Group(), m = matNovo(c, 0.5); [1, -1].forEach(s => { const b = bola(1, m); b.scale.set(0.3, 0.3, 0.75); b.position.z = 0.8 * s; l.add(b); }); l.quaternion.setFromUnitVectors(Z, d); l.userData.m = m; g.add(l); return l; };
  const nuc = bola(0.32, mat(cor(H.c))); nuc.add(rotulo(H.c, { h: 0.32 })); g.add(nuc);
  const s = bola(0.75, matNovo(0xffd166, 0.45)); g.add(s);
  const eixos = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)], fica = eixos.map(e => H.sobra.some(q => V(...q).equals(e)));
  const ps = eixos.map((e, i) => halter(e, fica[i] ? 0x3f74e6 : 0x7fd0e8));
  const hib = H.dirs.map(d => lobo(V(...d).normalize(), 0xb07cff)), ligs = H.dirs.map(d => { const m = bola(RAIO(H.lig), mat(cor(H.lig))); m.add(rotulo(H.lig, { h: 0.3 })); g.add(m); return { m, d: V(...d).normalize() }; });
  const nome = tipo.replace("3", "³").replace("2", "²");
  return { fim: 4.8, raio: 3.6,
    alt: `Hibridização ${nome} no ${H.f}: ${H.txt}`,
    passo(dt, t){
      const u = faixa(t, 1.2, 3), v = faixa(t, 3.1, 4.6);
      s.material.opacity = 0.45 * (1 - u); s.visible = u < 0.98;
      ps.forEach((p, i) => { if (!fica[i]) { p.userData.m.opacity = 0.5 * (1 - u); p.visible = u < 0.98; } });
      hib.forEach(l => { l.scale.setScalar(Math.max(0.001, u)); l.visible = u > 0.01; });
      ligs.forEach(o => { o.m.visible = v > 0; o.m.position.copy(o.d).multiplyScalar(2.05 + 2.6 * (1 - v)); });
      g.rotation.y = t * 0.3; g.rotation.x = 0.35;
      P.legenda(t < 1.2 ? `Antes: o átomo central (${H.c}) com 1 orbital s (amarelo) e 3 orbitais p (azuis).` : t < 3.1 ? `Hibridização ${nome}: ${H.txt}` : `Cada orbital híbrido se sobrepõe a um orbital do ${H.lig}: são ligações σ. Assim se explica a geometria do ${H.f}.`);
    } };
}

/* ---------- paramagnetismo: O₂ líquido preso no ímã ---------- */
export function cMagnetismo(P, sp){
  const g = new THREE.Group(); P.add(g); const box = new THREE.BoxGeometry(1, 1, 1), o2 = sp === "o2", el = o2 ? "O" : "N";
  [[-1.75, 0xd23b3b, "N"], [1.75, 0x2f6fd6, "S"]].forEach(([x, c, n]) => { const m = new THREE.Mesh(box, mat(c)); m.scale.set(1.2, 3.4, 1.6); m.position.set(x, 0.1, 0); g.add(m); const l = rotulo(n, { h: 0.45 }); l.position.set(x, -1, 0.9); g.add(l); });
  const jugo = new THREE.Mesh(box, mat(0x8a93a8)); jugo.scale.set(4.7, 0.9, 1.6); jugo.position.set(0, 2.25, 0); g.add(jugo);
  const r = semente(9), ps = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Group(); [-0.2, 0.2].forEach(x => { const b = bola(0.2, mat(cor(el))); b.position.x = x; m.add(b); }); g.add(m);
    return { m, x0: (r() - 0.5) * 1.4, t0: i * 0.55, slot: V(((i % 3) - 1) * 0.55, -0.9 + Math.floor(i / 3) * 0.42, (r() - 0.5) * 0.6) }; });
  const PER = 12;
  return { raio: 4.4, legenda: o2 ? "O₂ líquido despejado entre os polos de um ímã fica preso ali: o O₂ tem 2 elétrons desemparelhados (orbitais π*) e é paramagnético. O modelo de Lewis não explica isso; a teoria dos orbitais moleculares explica."
      : "N₂ líquido passa direto entre os polos: todos os seus elétrons estão emparelhados. O N₂ é diamagnético e quase não sente o ímã.",
    passo(dt, t){
      const tt = t % PER;
      ps.forEach(p => { const y = 6 - 3 * (tt - p.t0); if (tt < p.t0) { p.m.visible = false; return; } p.m.visible = true;
        if (o2 && y <= p.slot.y + 1.3) { const u = faixa(y, p.slot.y + 1.3, p.slot.y); p.m.position.set(p.x0 + (p.slot.x - p.x0) * u, Math.max(p.slot.y, y), p.slot.z * u); }
        else { p.m.position.set(p.x0, y, 0); if (y < -6) p.m.visible = false; }
        p.m.rotation.z = tt * 2 + p.t0; });
      g.rotation.y = Math.sin(t * 0.3) * 0.45;
    } };
}

/* ---------- energia de ligação ---------- */
const ENER = { hh: ["H", "H–H", 436, 1, 0.74], oo: ["O", "O=O", 495, 2, 1.21], nn: ["N", "N≡N", 941, 3, 1.1] };
export function cEnergia(P, k){
  const [el, f, E, n, d] = ENER[k], g = new THREE.Group(); P.add(g); const d0 = 1.2 + d * 0.5;
  const A = bola(RAIO(el), mat(cor(el))), B = bola(RAIO(el), mat(cor(el))); A.add(rotulo(el, { h: 0.3 })); B.add(rotulo(el, { h: 0.3 })); g.add(A, B);
  const lg = Array.from({ length: n }, () => { const c = cil(0.06, mLig()); g.add(c); return c; });
  const barras = Object.values(ENER).map(([, ff, ee], i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1, 0.42), matNovo(ff === f ? 0xffd166 : 0x7d8bb0, ff === f ? 0.95 : 0.4)); m.position.set(3.4 + i * 0.7, 0, 0); g.add(m); const l = rotulo(`${ff} ${ee}`, { h: 0.24 }); l.position.set(3.4 + i * 0.7, ee / 941 * 3.6 - 1.6, 0); g.add(l); return { m, ee, eu: ff === f }; });
  let t0 = null; const bt = P.botao("⚡ Fornecer energia", () => { if (t0 == null) { t0 = P.marca(); bt.textContent = "↻ De novo"; } else { t0 = null; bt.textContent = "⚡ Fornecer energia"; } });
  const a = V(), b = V();
  return { raio: 4.4, alt: `Energia de ligação: romper 1 mol de ligações ${f} exige ${E} kJ. Barras comparam H–H 436, O=O 495 e N≡N 941 kJ/mol.`,
    passo(dt, t){
      const tp = t0 == null ? -1 : t - t0, Ef = tp < 0 ? 0 : Math.min(E, E * tp / 4), rompeu = tp >= 4, amp = 0.04 + 0.4 * Ef / E;
      const sep = rompeu ? d0 + 4 * faixa(tp, 4, 5.6) : d0 + amp * Math.sin(t * 12);
      A.position.set(-sep / 2, 0, 0); B.position.set(sep / 2, 0, 0);
      lg.forEach((c, i) => { c.visible = !rompeu; const o = (i - (n - 1) / 2) * 0.16; a.set(-sep / 2, o, 0); b.set(sep / 2, o, 0); ligar(c, a, b); });
      barras.forEach(o => { const h = o.eu ? Math.max(0.02, Ef / 941 * 3.6) : o.ee / 941 * 3.6; o.m.scale.y = h; o.m.position.y = h / 2 - 1.8; });
      g.position.x = -1.2;
      P.legenda(rompeu ? `${E} kJ/mol fornecidos: a ligação ${f} se rompeu e os átomos se separaram. Quanto mais pares compartilhados, mais energia é preciso: N≡N (941) > O=O (495) > H–H (436).`
        : t0 == null ? `${f}: os átomos vibram em torno da distância de ligação. Toque em "Fornecer energia" para romper a ligação.` : `Energia fornecida: ${Math.round(Ef / 5) * 5} de ${E} kJ/mol. A vibração aumenta…`);
    } };
}

/* ---------- condutividade: íons que andam (ou não) entre os eletrodos ---------- */
const ION = { "Na⁺": [0x7b5cf0, 0.34, 1], "Cl⁻": [0x36b85c, 0.5, -1], "H₃O⁺": [0xff7a59, 0.36, 1], "OH⁻": [0xe5463d, 0.34, -1], "CH₃COO⁻": [0xead14a, 0.42, -1] };
export function cSolucao(P, { ions = [], neutros = 0, agua: comAgua = true, luz = 0, texto = "" }){
  const g = new THREE.Group(); P.add(g); const box = new THREE.BoxGeometry(1, 1, 1), r = semente(4), L = 3.3;
  [[-4.1, 0x2f6fd6, "−"], [4.1, 0xd23b3b, "+"]].forEach(([x, c, s]) => { const m = new THREE.Mesh(box, mat(c)); m.scale.set(0.3, 4.2, 2.2); m.position.x = x; g.add(m); const l = rotulo(s, { h: 0.6 }); l.position.set(x, 2.6, 0); g.add(l); });
  const lamp = bola(0.45, matNovo(0xffe066, 0.25 + 0.75 * luz, 0.2 + 1.2 * luz)); lamp.position.set(0, 3.2, 0); g.add(lamp);
  const fio = cil(0.04, mat(0x9aa6c8)); ligar(fio, V(-4.1, 2.1, 0), V(4.1, 2.1, 0)); g.add(fio);
  const ps = [];
  ions.forEach(([nome, n]) => { const [c, rr, q] = ION[nome]; for (let i = 0; i < n; i++) { const m = bola(rr, mat(c)); m.add(rotulo(nome, { h: 0.26 })); g.add(m); ps.push({ m, q, p: V((r() * 2 - 1) * L, (r() * 2 - 1) * 1.7, (r() * 2 - 1) * 0.9), f: r() * 9 }); } });
  for (let i = 0; i < neutros; i++) { const m = new THREE.Group(); for (let k = 0; k < 5; k++) { const b = bola(0.17, mat(k % 2 ? cor("O") : cor("C"))); b.position.set(Math.cos(k * 1.26) * 0.3, Math.sin(k * 1.26) * 0.3, 0); m.add(b); } g.add(m); ps.push({ m, q: 0, p: V((r() * 2 - 1) * L, (r() * 2 - 1) * 1.7, (r() * 2 - 1) * 0.9), f: r() * 9 }); }
  if (comAgua) for (let i = 0; i < 20; i++) { const w = agua(0.55); g.add(w); ps.push({ m: w, q: 0, p: V((r() * 2 - 1) * L, (r() * 2 - 1) * 1.8, (r() * 2 - 1) * 1), f: r() * 9, w: true }); }
  return { raio: 5, legenda: texto, alt: texto,
    passo(dt, t){
      ps.forEach(o => { o.p.x += -o.q * dt * 0.9; if (o.p.x < -L) o.p.x = L; if (o.p.x > L) o.p.x = -L;
        o.m.position.copy(o.p).add(V(Math.sin(t * 2 + o.f), Math.cos(t * 1.7 + o.f), Math.sin(t * 1.3 + o.f * 2)).multiplyScalar(0.25)); if (o.w) o.m.rotation.set(t + o.f, t * 0.7, 0); });
      lamp.material.emissiveIntensity = luz ? (0.6 + 0.6 * luz) * (0.85 + 0.15 * Math.sin(t * 8)) : 0;
      g.rotation.y = Math.sin(t * 0.2) * 0.25;
    } };
}
/* sólidos moleculares: açúcar e gelo-seco */
export function cMolecular(P, tipo){
  const g = new THREE.Group(); P.add(g); const ms = [];
  if (tipo === "gelo-seco") { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const m = new THREE.Group(), C = bola(0.3, mat(cor("C"))); m.add(C); [-1, 1].forEach(s => { const o = bola(0.28, mat(cor("O"))); o.position.x = 0.62 * s; m.add(o); }); m.position.set((i - 1) * 2, (j - 1) * 2, (k - 1) * 2); m.rotation.set((i + j) % 2 ? 0.8 : -0.8, (j + k) % 2 ? 0.8 : -0.8, 0); g.add(m); ms.push({ m, b: m.position.clone(), f: i + 2 * j + 3 * k }); } }
  else for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) { const m = new THREE.Group(); for (let q = 0; q < 12; q++) { const b = bola(q % 3 === 0 ? 0.2 : 0.17, mat(q % 3 === 0 ? cor("O") : q % 3 === 1 ? cor("C") : cor("H"))); b.position.set(Math.cos(q * 0.52) * (q < 6 ? 0.55 : 0.55) + (q < 6 ? -0.45 : 0.45), Math.sin(q * 1.05) * 0.4, Math.cos(q * 1.3) * 0.3); m.add(b); } m.position.set((i - 1) * 2.4, (j - 0.5) * 2.2, (k - 0.5) * 2.2); m.rotation.y = (i + j + k) * 0.9; g.add(m); ms.push({ m, b: m.position.clone(), f: i + 2 * j + 3 * k }); }
  const TXT = tipo === "gelo-seco" ? "Gelo-seco (CO₂ sólido): moléculas apolares presas umas às outras por forças fracas (dispersão de London). Por isso ele passa direto a gás, a −78 °C. Sem íons nem elétrons livres: não conduz."
    : "Açúcar (sacarose) sólido: moléculas inteiras, cada uma com ligações covalentes por dentro, presas às vizinhas por ligações de hidrogênio. Não há íons nem elétrons livres: não conduz eletricidade, nem sólido nem dissolvido.";
  return { raio: 4.4, legenda: TXT, alt: TXT, passo(dt, t){ ms.forEach(o => o.m.position.copy(o.b).add(V(Math.sin(t * 3 + o.f), Math.cos(t * 2.5 + o.f), 0).multiplyScalar(0.04))); g.rotation.y = t * 0.12; } };
}
/* dissolução do NaCl em água, passo a passo */
export function cDissolver(P){
  const g = new THREE.Group(); P.add(g); const a = 1.25, ions = [], r = semente(8);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) { const na = (i + j + k) % 2 === 0, m = bola(na ? 0.34 : 0.56, mat(cor(na ? "Na" : "Cl"))); const b = V((i - 1) * a, (j - 1) * a, (k - 0.5) * a); m.position.copy(b); g.add(m); ions.push({ m, b, na }); }
  const fora = ions.slice().sort((x, y) => y.b.length() - x.b.length()).slice(0, 8), T0 = 3, DD = 1.5, PER = T0 + DD * fora.length + 4;
  fora.forEach((o, q) => { o.t = T0 + DD * q; o.dir = o.b.clone().add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.4)).normalize();
    o.cam = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]].map(v => { const d = V(...v), w = agua(0.7); if (o.na) orientarBis(w, d); else orientar(w, d.clone().negate(), segundoH(d.clone().negate())); w.visible = false; g.add(w); return { w, d }; }); });
  const livres = Array.from({ length: 18 }, (_, i) => { const w = agua(0.7); g.add(w); return { w, p: V((r() * 2 - 1) * 5, (r() * 2 - 1) * 3, (r() * 2 - 1) * 2.5), f: i }; });
  const FASES = ["1 · O cristal de NaCl cai na água. As moléculas de água estão em volta, em todas as direções.", "2 · A água se orienta: o lado do O (δ−) se volta para o Na⁺ e o lado dos H (δ+) para o Cl⁻.",
    "3 · A atração íon-dipolo arranca primeiro os íons das pontas e das quinas do cristal.", "4 · Cada íon sai cercado de moléculas de água (hidratado). Aos poucos o cristal some: o sal se dissolveu."];
  return { fim: PER - 1, raio: 5.4, alt: FASES.join(" "),
    passo(dt, t){
      const tt = t % PER;
      fora.forEach(o => { const u = faixa(tt, o.t, o.t + 2.2); o.m.position.copy(o.b).addScaledVector(o.dir, 5.2 * u); o.cam.forEach(c => { c.w.visible = tt > o.t - 0.6; c.w.position.copy(o.m.position).addScaledVector(c.d, o.na ? 1.4 : 1.7); }); });
      livres.forEach(o => { o.w.position.copy(o.p).add(V(Math.sin(t + o.f), Math.cos(t * 0.8 + o.f), Math.sin(t * 0.6 + o.f)).multiplyScalar(0.6)); o.w.rotation.set(t * 0.5 + o.f, t * 0.4, 0); });
      g.rotation.y = Math.sin(t * 0.2) * 0.4;
      P.legenda(FASES[tt < 1.5 ? 0 : tt < T0 ? 1 : tt < T0 + DD * 3 ? 2 : 3]);
    } };
}
/* misturas: óleo e água; iodo em hexano */
export function cMistura(P, tipo){
  const g = new THREE.Group(); P.add(g); const r = semente(6), ps = [], oleo = tipo === "oleo";
  const cadeia = n => { const m = new THREE.Group(); for (let i = 0; i < n; i++) { const b = bola(0.2, mat(cor("C"))); b.position.set((i - (n - 1) / 2) * 0.42, (i % 2) * 0.28, 0); m.add(b); } return m; };
  for (let i = 0; i < (oleo ? 9 : 12); i++) { const m = cadeia(oleo ? 8 : 6); g.add(m); ps.push({ m, cima: true, p: V((r() * 2 - 1) * 3, oleo ? 0.8 + r() * 1.6 : (r() * 2 - 1) * 2.2, (r() * 2 - 1) * 1.5), f: r() * 9 }); }
  if (oleo) for (let i = 0; i < 22; i++) { const w = agua(0.7); g.add(w); ps.push({ m: w, cima: false, p: V((r() * 2 - 1) * 3, -0.6 - r() * 1.8, (r() * 2 - 1) * 1.5), f: r() * 9 }); }
  else for (let i = 0; i < 6; i++) { const m = new THREE.Group(); [-0.34, 0.34].forEach(x => { const b = bola(0.33, mat(cor("I"))); b.position.x = x; m.add(b); }); g.add(m); ps.push({ m, cima: true, p: V((r() * 2 - 1) * 3, (r() * 2 - 1) * 2.2, (r() * 2 - 1) * 1.5), f: r() * 9 }); }
  let t0 = null; if (oleo) P.botao("🥄 Agitar", () => { t0 = P.marca(); });
  const TXT = oleo ? "Óleo (apolar, cadeias de carbono) e água (polar): as moléculas de água ficam presas umas às outras por ligações de hidrogênio e empurram o óleo para fora. Agitar mistura só por um instante; depois as camadas se separam de novo, e o óleo, menos denso, fica em cima."
    : "Iodo (I₂, apolar) em hexano (apolar): as moléculas se misturam porque as atrações entre elas são do mesmo tipo (dispersão de London). Semelhante dissolve semelhante.";
  return { raio: 4.4, legenda: TXT, alt: TXT,
    passo(dt, t){
      const tp = t0 == null ? 99 : t - t0, mix = oleo ? (1 - faixa(tp, 1.2, 4)) * faixa(tp, 0, 0.6) : 0;
      ps.forEach((o, i) => { const alvoY = mix ? (((i * 37) % 10) / 10 * 2 - 1) * 2.2 : o.p.y; o.m.position.set(o.p.x + Math.sin(t * 1.3 + o.f) * 0.3, o.p.y + (alvoY - o.p.y) * mix + Math.cos(t * 1.1 + o.f) * 0.15, o.p.z); o.m.rotation.set(Math.sin(t + o.f) * 0.5, t * 0.3 + o.f, 0); });
      g.rotation.y = Math.sin(t * 0.2) * 0.35;
    } };
}

/* ======================================================================
   registro: cada cena é uma função que devolve uma especificação nova
   ====================================================================== */
const it = (rot, f, a, extra) => ({ rot, f, a, ...extra });
const mol = (id, o = {}) => ({ id, ...o });
export const CENAS = {
  atomo: () => ({ titulo: "O átomo em camadas, com os elétrons em movimento", inicial: 4, d2: figura("atomo"), itens: ["H", "C", "N", "O", "Na", "Mg", "Cl", "Ar"].map(s => it(s, cAtomo, s)) }),
  ions: () => ({ titulo: "Formação de íons: o metal passa elétrons ao ametal", itens: [it("NaCl", cIons, parIonico("Na", "Cl")), it("LiF", cIons, parIonico("Li", "F")), it("MgO", cIons, parIonico("Mg", "O")), it("MgCl₂", cIons, parIonico("Mg", "Cl")), it("Na₂O", cIons, parIonico("Na", "O")), it("AlCl₃", cIons, parIonico("Al", "Cl"))] }),
  cristal: () => ({ titulo: "O retículo cristalino em 3D", itens: [it("NaCl", cCristal, { m: "Na", x: "Cl" }), it("KCl", cCristal, { m: "K", x: "Cl" }), it("MgO", cCristal, { m: "Mg", x: "O", q: 2 })] }),
  compartilhar: () => ({ titulo: "Compartilhar pares de elétrons", itens: [it("H₂ · simples", cCompartilhar, "h2"), it("Cl₂ · simples", cCompartilhar, "cl2"), it("O₂ · dupla", cCompartilhar, "o2"), it("N₂ · tripla", cCompartilhar, "n2"),
    it("HCl", cCompartilhar, "hcl"), it("H₂O", cCompartilhar, "h2o"), it("CO₂", cCompartilhar, "co2"), it("HCN", cCompartilhar, "hcn")] }),
  metal: () => ({ titulo: "O mar de elétrons", d2: figura("metalica"), itens: [it("Cobre", cMetal, { el: "Cu" }), it("Alumínio", cMetal, { el: "Al", q: 3 }), it("Ferro", cMetal, { el: "Fe", q: 2 })] }),
  hiper: () => ({ titulo: "Camada expandida em 3D (dados do GeoMol)", itens: [it("PCl₅", cMol, mol("pcl5")), it("SF₆", cMol, mol("sf6")), it("XeF₄", cMol, mol("xef4"))] }),
  limites: () => ({ titulo: "Quando o octeto não basta", itens: [it("BF₃ · octeto incompleto", cMol, mol("bf3")), it("NO₂ · radical", cMol, mol("no2")), it("O₂ · paramagnético", cMol, mol("o2"))] }),
  geometria: () => ({ titulo: "Geometria molecular em 3D (dados do GeoMol)", d2: figura("geometria"), itens: [["CO₂", "co2"], ["BF₃", "bf3"], ["CH₄", "ch4"], ["NH₃", "nh3"], ["H₂O", "h2o"], ["PCl₅", "pcl5"], ["SF₆", "sf6"]].map(([r, id]) => it(r, cMol, mol(id, { repulsao: true, poliedro: true }))) }),
  polaridade: () => ({ titulo: "Polaridade em 3D: as setas se anulam ou se somam?", d2: figura("polaridade"), itens: [["CO₂", "co2"], ["H₂O", "h2o"], ["NH₃", "nh3"], ["BF₃", "bf3"], ["CCl₄", "ccl4"], ["CHCl₃", "chcl3"]].map(([r, id]) => it(r, cMol, mol(id, { dipolo: true }))) }),
  agua: () => ({ titulo: "Água: ligações químicas dentro, ligações de hidrogênio entre", itens: [it("Água líquida", cAgua, {}), it("Vapor", cAgua, { vapor: true }), it("Gelo", cGelo)] }),
  interacoes: () => ({ titulo: "Os tipos de interação em 3D", itens: [it("London (I₂)", cInteracao, "london"), it("Dipolo-dipolo (HCl)", cInteracao, "dipolo"), it("Ligação de H (H₂O)", cInteracao, "hidrogenio"), it("Íon-dipolo (Na⁺)", cInteracao, "na"), it("Íon-dipolo (Cl⁻)", cInteracao, "cl")] }),
  diaadia: () => ({ titulo: "No dia a dia: gelo e DNA", itens: [it("Gelo que boia", cGelo), it("DNA", cDNA)] }),
  casa: () => ({ titulo: "Na cozinha e na casa", itens: [it("Água", cMol, mol("h2o")), it("Sal de cozinha", cCristal, { m: "Na", x: "Cl" }), it("Açúcar", cMolecular, "acucar"), it("Óleo e água", cMistura, "oleo"), it("Sal se dissolvendo", cDissolver)] }),
  saude: () => ({ titulo: "Saúde e biotecnologia: o DNA", itens: [it("DNA e PCR", cDNA)] }),
  campo: () => ({ titulo: "No campo: fertilizantes e calagem", itens: [it("N₂ do ar", cCompartilhar, "n2"), it("Amônia (NH₃)", cMol, mol("nh3")), it("KCl", cCristal, { m: "K", x: "Cl" }), it("Carbonato (CO₃²⁻)", cMol, mol("co3-2"))] }),
  tecno: () => ({ titulo: "Tecnologia e meio ambiente", itens: [it("Cobre", cMetal, { el: "Cu" }), it("Alumínio", cMetal, { el: "Al", q: 3 }), it("Silício", cRede, "silicio"), it("Grafeno", cGrafeno, {}), it("CO₂ e o efeito estufa", cCO2IR), it("Ozônio", cMol, mol("o3"))] }),
  mo: () => ({ titulo: "Orbitais moleculares, preenchidos um elétron por vez", d2: figura("avancado"), itens: [it("O₂", cMO, "o2"), it("N₂", cMO, "n2"), it("H₂", cMO, "h2"), it("He₂", cMO, "he2")] }),
  hibrido: () => ({ titulo: "Hibridização em 3D", itens: [it("sp³ · CH₄", cHibrido, "sp3"), it("sp² · BF₃", cHibrido, "sp2"), it("sp · BeCl₂", cHibrido, "sp")] }),
  magnetismo: () => ({ titulo: "Paramagnetismo: o O₂ fica preso no ímã", itens: [it("O₂ líquido", cMagnetismo, "o2"), it("N₂ líquido", cMagnetismo, "n2")] }),
  energia: () => ({ titulo: "Energia de ligação: romper custa energia", itens: [it("H–H", cEnergia, "hh"), it("O=O", cEnergia, "oo"), it("N≡N", cEnergia, "nn")] }),
  /* ferramentas do LabLigações */
  "lab-tabela": () => ({ titulo: "O elemento escolhido em 3D", itens: [it("Na", cAtomo, "Na")] }),
  "lab-ions": () => ({ titulo: "A transferência de elétrons em 3D", itens: [it("LiCl", cIons, parIonico("Li", "Cl"))] }),
  "lab-cristal": () => ({ titulo: "O cristal em 3D: as camadas de cima e de baixo", itens: [it("NaCl", cCristal, { m: "Na", x: "Cl" })] }),
  "lab-lewis": () => ({ titulo: "A molécula escolhida em 3D", itens: [it("H₂", cCompartilhar, "h2")] }),
  "lab-agua": () => ({ titulo: "Os três estados da água em 3D", itens: [it("Gelo", cGelo), it("Água líquida", cAgua, {}), it("Vapor", cAgua, { vapor: true })] }),
  "lab-metal": () => ({ titulo: "O mar de elétrons em 3D", itens: [it("Cobre", cMetal, { el: "Cu" })] }),
  "lab-condutividade": () => ({ titulo: "Por dentro de cada material", itens: [it("Fio de cobre", cMetal, { el: "Cu" }), it("Grafite", cGrafeno, { camadas: 3 }), it("Sal sólido", cCristal, { m: "Na", x: "Cl" }),
    it("Sal fundido", cSolucao, { ions: [["Na⁺", 9], ["Cl⁻", 9]], agua: false, luz: 1, texto: "NaCl fundido (801 °C): o cristal desmontou e os íons ficaram livres. Os Na⁺ andam para o polo −, os Cl⁻ para o polo +: há corrente e a lâmpada acende. No sal sólido os íons ficam presos e não há corrente." }),
    it("Açúcar sólido", cMolecular, "acucar"), it("Diamante", cRede, "diamante")] }),
  "lab-solucoes": () => ({ titulo: "Por dentro de cada solução", itens: [
    it("Água destilada", cSolucao, { ions: [["H₃O⁺", 1], ["OH⁻", 1]], luz: 0.04, texto: "Água destilada: quase só moléculas de H₂O. Há pouquíssimos íons (H₃O⁺ e OH⁻), e a lâmpada não acende." }),
    it("Água com sal", cSolucao, { ions: [["Na⁺", 7], ["Cl⁻", 7]], luz: 1, texto: "Água com sal: o NaCl se dissolve em íons Na⁺ e Cl⁻, que andam até os eletrodos de carga oposta. Há corrente e a lâmpada acende: solução eletrolítica." }),
    it("Água com açúcar", cSolucao, { neutros: 7, luz: 0, texto: "Água com açúcar: as moléculas de sacarose se espalham inteiras, sem formar íons. Nada carrega carga até os eletrodos e a lâmpada não acende." }),
    it("Ácido clorídrico", cSolucao, { ions: [["H₃O⁺", 7], ["Cl⁻", 7]], luz: 1, texto: "HCl em água: a molécula reage com a água e forma íons H₃O⁺ e Cl⁻ (ionização). Muitos íons: a lâmpada acende forte." }),
    it("Vinagre", cSolucao, { ions: [["H₃O⁺", 2], ["CH₃COO⁻", 2]], neutros: 6, luz: 0.35, texto: "Vinagre: só uma parte do ácido acético se ioniza; a maioria fica em moléculas inteiras. Poucos íons: a lâmpada acende fraca (eletrólito fraco)." }),
    it("Soda cáustica", cSolucao, { ions: [["Na⁺", 7], ["OH⁻", 7]], luz: 1, texto: "NaOH em água: o composto iônico se separa em Na⁺ e OH⁻ (dissociação). A lâmpada acende." })] }),
  "lab-dissolucao": () => ({ titulo: "A dissolução do sal em 3D", itens: [it("Dissolução", cDissolver), it("Na⁺ hidratado", cInteracao, "na"), it("Cl⁻ hidratado", cInteracao, "cl")] }),
  "lab-solubilidade": () => ({ titulo: "Polar e apolar por dentro", itens: [it("Óleo e água", cMistura, "oleo"), it("Iodo em hexano", cMistura, "iodo"), it("Sal em água", cDissolver)] }),
  "lab-propriedades": () => ({ titulo: "Os nove materiais por dentro", itens: [it("NaCl", cCristal, { m: "Na", x: "Cl" }), it("MgO", cCristal, { m: "Mg", x: "O", q: 2 }), it("Sacarose", cMolecular, "acucar"), it("Água", cAgua, {}), it("CO₂ (gelo-seco)", cMolecular, "gelo-seco"),
    it("Diamante", cRede, "diamante"), it("Quartzo (SiO₂)", cRede, "quartzo"), it("Cobre", cMetal, { el: "Cu" }), it("Ferro", cMetal, { el: "Fe", q: 2 })] })
};
export function montarSlots(raiz){
  return [...raiz.querySelectorAll(".c3d-slot")].map(s => CENAS[s.dataset.c] ? montarCena(s, CENAS[s.dataset.c]()) : null).filter(Boolean);
}
/* as ferramentas do laboratório que trocam o 3D conforme a escolha */
export function sincronizarLab(id, caixa, cena){
  const q = s => caixa.querySelector(s);
  if (id === "tabela") {
    const ir = s => s && cena.trocar([it(s, cAtomo, s)]);
    caixa.addEventListener("click", e => { const b = e.target.closest(".tp-el"); if (b) ir(b.dataset.s); });
    const sel = q("#tpSel"); if (sel) sel.addEventListener("change", () => ir(sel.value));
  }
  if (id === "ions") {
    const ir = () => { const m = q("#iM"), x = q("#iX"); if (m && x) cena.trocar([it(m.value + x.value, cIons, parIonico(m.value, x.value))]); };
    caixa.addEventListener("change", e => { if (e.target.id === "iM" || e.target.id === "iX") ir(); }); ir();
  }
  if (id === "lewis") {
    const ir = () => { const s = q("#lMol"); if (!s) return; const v = s.value; cena.trocar([ESPECIES[v] ? it(v, cCompartilhar, v) : it(v, cMol, mol({ co3: "co3-2" }[v] || v))]); };
    caixa.addEventListener("change", e => { if (e.target.id === "lMol") ir(); }); ir();
  }
}
