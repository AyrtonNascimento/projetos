/* Ludo das Ligações Químicas · cenas 3D animadas (Etapa 3)
   Parte 1: átomo em camadas, formação de íons, retículo cristalino, compartilhamento de pares,
   mar de elétrons e moléculas do GeoMol (geometria, polaridade, pares isolados, repulsão). */
import { THREE, cor, RAIO, mat, matNovo, E_VAL, E_INT, bola, cil, ligar, rotulo, suave, faixa, semente, V } from "./palco3d.js";
import { construirGrupo, descricao, Visor } from "../../geometriamolecular/js/visor3d.js";
import { el as elem, CAMADAS } from "./conteudo/elementos.js";
import { MOLS, avaliar, lewisSVG } from "./labmol.js";
import { figura } from "./figuras.js";

const SUP = { 1: "⁺", 2: "²⁺", 3: "³⁺" }, SUB = n => n > 1 ? String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]) : "";
const NEG = { 1: "⁻", 2: "²⁻", 3: "³⁻" };

/* ---------- átomo de Bohr (camadas com elétrons girando) ---------- */
const INCL = [[0.25, 0, 0.1], [1.15, 0.35, 0], [-0.55, 0.95, 0.3], [0.75, -0.9, 0.5], [-1.1, -0.4, 0.8]];
export function atomoBohr(s, cam, { esc = 1, extra = 0, nome = true } = {}){
  const g = new THREE.Group(), nuc = bola(0.42 * esc, mat(cor(s)));
  g.add(nuc);
  const lab = rotulo(s, { h: 0.4 * esc }); if (nome) g.add(lab);
  const aneis = cam.map((n, k) => {
    const R = (1.05 + 0.72 * k) * esc, pl = new THREE.Group(); pl.rotation.set(...INCL[k]);
    const tor = new THREE.Mesh(new THREE.TorusGeometry(R, 0.014 * esc, 6, 96), new THREE.MeshBasicMaterial({ color: 0x9aa6c8, transparent: true, opacity: 0.55 }));
    pl.add(tor); g.add(pl);
    const ult = k === cam.length - 1, tot = n + (ult ? extra : 0), es = [];
    for (let i = 0; i < tot; i++) { const e = bola(0.11 * esc, ult ? E_VAL : E_INT); pl.add(e); es.push(e); if (i >= n) e.visible = false; }
    return { pl, tor, R, es, ult, w: 1.6 / (k + 1), fase: k * 0.7 };
  });
  const girar = (t, tUlt = t) => aneis.forEach(a => { const tt = a.ult ? tUlt : t; a.es.forEach((e, i) => { const ang = a.fase + i * 2 * Math.PI / a.es.length + a.w * tt; e.position.set(a.R * Math.cos(ang), a.R * Math.sin(ang), 0); }); });
  girar(0);
  return { g, nuc, lab, aneis, girar, R: aneis.length ? aneis[aneis.length - 1].R : 0.5 };
}
const camTxt = c => c.map((n, i) => `${CAMADAS[i]} = ${n}`).join(" · ");

export function cAtomo(P, s){
  const e = elem(s), A = atomoBohr(s, e.cam); P.add(A.g);
  const v = e.val, k = e.cam.length - 1;
  return { raio: A.R + 0.4, passo: (dt, t) => { A.girar(t); A.g.rotation.y = t * 0.12; },
    legenda: `${e.nome} (${s}), Z = ${e.z}: ${e.z} prótons no núcleo e ${e.z} elétrons nas camadas ${camTxt(e.cam)}.` + (v != null ? ` ${v} elétron${v > 1 ? "s" : ""} de valência (em rosa) na camada ${CAMADAS[k]}.` : " Elemento de transição: a camada de valência envolve também o subnível d."),
    alt: `Modelo de camadas do ${e.nome}: núcleo no centro e ${e.cam.length} camadas com ${e.cam.join(", ")} elétrons.` };
}

/* ---------- formação de íons: o metal passa elétrons ao ametal ---------- */
const mdc = (a, b) => b ? mdc(b, a % b) : a;
export function parIonico(m, x){
  const vm = elem(m).val, gx = 8 - elem(x).val, g = mdc(vm, gx);
  return { m, x, nm: gx / g, nx: vm / g };
}
export function cIons(P, { m, x, nm, nx }){
  const em = elem(m), ex = elem(x), vm = em.val, vx = ex.val, ganha = 8 - vx;
  const maxR = 1.05 + 0.72 * (Math.max(em.cam.length, ex.cam.length) - 1), cnt = Math.max(nm, nx);
  const esc = Math.min(cnt >= 3 ? 0.6 : cnt === 2 ? 0.76 : 1, 2.6 / maxR);
  const ms = [], xs = [], X0 = 3.5 * Math.max(esc, 0.8), X1 = (em.cam.length - 1 + ex.cam.length) * 0.72 * esc + 1.0 * esc;
  const posY = (i, n) => (i - (n - 1) / 2) * 5.4 * esc;
  for (let i = 0; i < nm; i++) { const A = atomoBohr(m, em.cam, { esc }); A.g.position.set(-X0, posY(i, nm), 0); A.ion = rotulo(m + SUP[vm], { h: 0.4 * esc }); A.ion.visible = false; A.g.add(A.ion); P.add(A.g); ms.push(A); }
  for (let i = 0; i < nx; i++) { const A = atomoBohr(x, ex.cam, { esc, extra: ganha }); A.g.position.set(X0, posY(i, nx), 0); A.ion = rotulo(x + NEG[ganha], { h: 0.4 * esc }); A.ion.visible = false; A.g.add(A.ion); P.add(A.g); xs.push(A); }
  const tr = []; let k = 0, cap = Array(nx).fill(0);
  ms.forEach((A, i) => { for (let j = 0; j < vm; j++) { while (cap[k] >= ganha) k++; tr.push({ de: A.aneis[A.aneis.length - 1].es[j], para: xs[k].aneis[xs[k].aneis.length - 1].es[vx + cap[k]], fly: bola(0.11 * esc, E_VAL) }); cap[k]++; } });
  tr.forEach(q => { q.fly.visible = false; P.add(q.fly); });
  const T0 = 1.6, D = 1.3, tA = T0 + D * tr.length, FIM = tA + 6;
  const a = V(), b = V(), c = V(), w = V();
  const form = m + SUB(nm) + x + SUB(nx), camIon = A => A.cam.slice(0, -1), camAn = ex.cam.slice(0, -1).concat(8);
  const fases = [
    `${em.nome}: ${em.cam.join(", ")} (${vm} elétron${vm > 1 ? "s" : ""} de valência) · ${ex.nome}: ${ex.cam.join(", ")} (${vx} de valência). O metal tem poucos elétrons na última camada; o ametal, quase 8.`,
    `O ${em.nome.toLowerCase()} perde ${vm === 1 ? "o seu elétron" : `os seus ${vm} elétrons`} de valência e ${nx > 1 ? `cada ${ex.nome.toLowerCase()} recebe ${ganha}` : `o ${ex.nome.toLowerCase()} recebe ${ganha * 1}`} (setas de elétron em rosa).`,
    `${m}${SUP[vm]} (${camIon(em).join(", ")}) e ${x}${NEG[ganha]} (${camAn.join(", ")}): todos ficam com a última camada completa, como um gás nobre.`,
    `Cargas opostas se atraem: ligação iônica. ${nm > 1 || nx > 1 ? `São ${nm} ${m}${SUP[vm]} para ${nx} ${x}${NEG[ganha]}, e as cargas se anulam: ` : "Proporção 1 : 1: "}${form}.`
  ];
  return { fim: tA + 3.4, raio: X0 + 3 * esc + Math.max(nm, nx) * 1.6 * esc,
    alt: `Animação: ${form}. ${fases.join(" ")}`,
    d2: m === "Na" && x === "Cl" ? figura("ions") : null,
    passo(dt, tt){
      const t = tt % FIM;
      ms.forEach(A => A.girar(t, Math.min(t, T0))); xs.forEach(A => A.girar(t));
      tr.forEach((q, i) => {
        const s = T0 + D * i;
        if (t < s) { q.de.visible = true; q.para.visible = false; q.fly.visible = false; }
        else if (t < s + D) {
          q.de.visible = false; q.para.visible = false; q.fly.visible = true;
          P.conteudo.worldToLocal(q.de.getWorldPosition(a)); P.conteudo.worldToLocal(q.para.getWorldPosition(b));
          c.addVectors(a, b).multiplyScalar(0.5).add(V(0, 2.2 * esc, 1.2 * esc));
          const u = suave((t - s) / D);
          w.copy(a).multiplyScalar((1 - u) * (1 - u)).addScaledVector(c, 2 * u * (1 - u)).addScaledVector(b, u * u); q.fly.position.copy(w);
        } else { q.de.visible = false; q.para.visible = true; q.fly.visible = false; }
      });
      const f = faixa(t, tA, tA + 1), mv = faixa(t, tA + 1, tA + 3);
      ms.forEach((A, i) => { A.aneis[A.aneis.length - 1].tor.material.opacity = 0.55 * (1 - f); A.g.scale.setScalar(1 - 0.12 * f); A.lab.visible = t < tA; A.ion.visible = t >= tA; A.g.position.x = -X0 + (X0 - X1 / 2) * mv; });
      xs.forEach(A => { A.g.scale.setScalar(1 + 0.06 * f); A.lab.visible = t < tA; A.ion.visible = t >= tA; A.g.position.x = X0 - (X0 - X1 / 2) * mv; });
      P.legenda(fases[t < T0 ? 0 : t < tA ? 1 : t < tA + 1.4 ? 2 : 3]);
    } };
}

/* ---------- retículo cristalino (NaCl, KCl, MgO) ---------- */
export function cCristal(P, { m = "Na", x = "Cl", q = 1 } = {}){
  const n = 4, a = 1.25, rm = { Na: 0.34, K: 0.44, Mg: 0.3, Li: 0.26, Ca: 0.36 }[m] || 0.34, rx = { Cl: 0.58, O: 0.5, F: 0.46, Br: 0.62 }[x] || 0.56;
  const mM = matNovo(cor(m), 1), mX = matNovo(cor(x), 1), fM = matNovo(cor(m), 0.12), fX = matNovo(cor(x), 0.12);
  const ions = [], r = semente(11), g = new THREE.Group(); P.add(g);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
    const metal = (i + j + k) % 2 === 0, me = bola(metal ? rm : rx, metal ? mM : mX);
    const base = V((i - 1.5) * a, (j - 1.5) * a, (k - 1.5) * a), ini = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(9 + r() * 4);
    g.add(me); ions.push({ me, base, ini, i, j, k, metal, atraso: r() * 1.2 });
  }
  const ctr = ions.find(o => o.i === 1 && o.j === 1 && o.k === 2), viz = ions.filter(o => Math.abs(o.i - 1) + Math.abs(o.j - 1) + Math.abs(o.k - 2) === 1);
  const linhas = viz.map(() => { const c = cil(0.04, mat(0xffd166, 1, 0.5)); c.visible = false; g.add(c); return c; });
  let destaque = false, pancada = null;
  const f = `${m}${x}`, cm = m + SUP[q], cx = x + NEG[q];
  const base = `Retículo cristalino do ${f}: cada ${cm} fica cercado por 6 ${cx} e cada ${cx} por 6 ${cm} (4 na mesma camada, 1 em cima e 1 embaixo). Proporção 1 : 1.`;
  P.botao(`🔎 Vizinhos de um ${cm}`, b => { destaque = b.getAttribute("aria-pressed") === "true"; }, { alterna: true });
  const bp = P.botao("💥 Dar uma pancada", () => { if (pancada == null) { pancada = P.marca(); bp.textContent = "↻ Montar de novo"; } else { pancada = null; P.t = 0; bp.textContent = "💥 Dar uma pancada"; } });
  const p = V();
  return { fim: 2.6, raio: 4.2, d2: m === "Na" ? figura("ionica") : null,
    alt: base + " Animação: os íons chegam e se encaixam; a pancada desloca uma camada e o cristal se parte.",
    passo(dt, t){
      const tp = pancada == null ? -1 : t - pancada, sh = faixa(tp, 0, 0.6) * a, up = faixa(tp, 0.9, 2.1);
      ions.forEach(o => {
        const u = faixa(t, o.atraso, o.atraso + 1.3);
        p.lerpVectors(o.ini, o.base, u);
        if (o.j >= 2) { p.x += sh; p.y += up * 2.4; p.z += up * 0.6; }
        o.me.position.copy(p);
        o.me.material = destaque && o !== ctr && !viz.includes(o) ? (o.metal ? fM : fX) : (o.metal ? mM : mX);
      });
      linhas.forEach((c, i) => { c.visible = destaque && pancada == null; if (c.visible) ligar(c, ctr.me.position, viz[i].me.position); });
      g.rotation.y = t * 0.15;
      P.legenda(pancada != null && tp > 0.2 ? `A pancada desloca uma camada: íons de mesma carga ficam frente a frente, se repelem e o cristal se parte. Por isso o ${f} é duro, mas quebradiço.`
        : destaque ? `O ${cm} destacado tem 6 vizinhos ${cx} (linhas amarelas): 4 na camada, 1 em cima e 1 embaixo. O retículo inteiro é uma rede de atrações.` : base);
    } };
}

/* ---------- compartilhamento de pares (ligação covalente) ---------- */
const ESP = {
  h2: { f: "H₂", simples: true, at: [["H", -0.72, 0, 0], ["H", 0.72, 0, 0]], lig: [[0, 1, 1]], iso: [0, 0], txt: "os dois H compartilham 1 par: ligação simples (σ). Cada H fica com 2 elétrons (dueto)." },
  cl2: { f: "Cl₂", simples: true, at: [["Cl", -1.05, 0, 0], ["Cl", 1.05, 0, 0]], lig: [[0, 1, 1]], iso: [3, 3], txt: "cada Cl entra com 1 elétron no par compartilhado: ligação simples. Cada Cl fica com 8 (3 pares isolados e 1 par ligante)." },
  o2: { f: "O₂", simples: true, at: [["O", -0.85, 0, 0], ["O", 0.85, 0, 0]], lig: [[0, 1, 2]], iso: [2, 2], txt: "os dois O compartilham 2 pares: ligação dupla (1 σ e 1 π). Cada O fica com 8." },
  n2: { f: "N₂", simples: true, at: [["N", -0.8, 0, 0], ["N", 0.8, 0, 0]], lig: [[0, 1, 3]], iso: [1, 1], txt: "os dois N compartilham 3 pares: ligação tripla (1 σ e 2 π), 941 kJ/mol, uma das mais fortes. Cada N fica com 8." },
  hcl: { f: "HCl", simples: false, at: [["H", -1.3, 0, 0], ["Cl", 0.65, 0, 0]], lig: [[0, 1, 1]], iso: [0, 3], txt: "H e Cl compartilham 1 par: ligação simples. O Cl atrai mais o par (é mais eletronegativo): ligação polar." },
  h2o: { f: "H₂O", simples: false, at: [["O", 0, 0.45, 0], ["H", -1.3, -0.55, 0], ["H", 1.3, -0.55, 0]], lig: [[0, 1, 1], [0, 2, 1]], iso: [2, 0, 0], txt: "o O compartilha 1 par com cada H: duas ligações simples. Sobram 2 pares isolados no O." },
  co2: { f: "CO₂", simples: false, at: [["O", -1.8, 0, 0], ["C", 0, 0, 0], ["O", 1.8, 0, 0]], lig: [[0, 1, 2], [1, 2, 2]], iso: [2, 0, 2], txt: "o C compartilha 2 pares com cada O: duas ligações duplas. O C fica com 8, e cada O também." },
  hcn: { f: "HCN", simples: false, at: [["H", -2.35, 0, 0], ["C", -0.75, 0, 0], ["N", 0.85, 0, 0]], lig: [[0, 1, 1], [1, 2, 3]], iso: [0, 0, 1], txt: "H–C é simples e C≡N é tripla: o C compartilha 4 pares e fica com 8." },
  nh3: { f: "NH₃", simples: false, at: [["N", 0, 0.45, 0], ["H", -1.25, -0.25, 0.55], ["H", 1.25, -0.25, 0.55], ["H", 0, -0.25, -1.3]], lig: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], iso: [1, 0, 0, 0], txt: "o N compartilha 1 par com cada H: três ligações simples. Sobra 1 par isolado no N." },
  ch4: { f: "CH₄", simples: false, at: [["C", 0, 0, 0], ["H", 0.9, 0.9, 0.9], ["H", -0.9, -0.9, 0.9], ["H", -0.9, 0.9, -0.9], ["H", 0.9, -0.9, -0.9]], lig: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], iso: [0, 0, 0, 0, 0], txt: "o C compartilha 1 par com cada H: quatro ligações simples e nenhum par isolado." }
};
export const ESPECIES = ESP;
const ORIG = [0x2aa8ff, 0xffa31a, 0x45d16e, 0xc86bff, 0xff5d73];
function perp(u){ const p = V().crossVectors(u, V(0, 0, 1)); if (p.lengthSq() < 1e-4) p.crossVectors(u, V(0, 1, 0)); return p.normalize(); }
export function cCompartilhar(P, id){
  const E = ESP[id], N = E.at.length, pos0 = E.at.map(a => V(a[1], a[2], a[3])), ctr = pos0.reduce((s, p) => s.add(p), V()).multiplyScalar(1 / N);
  const rA = E.at.map(a => RAIO(a[0])), g = new THREE.Group(); P.add(g);
  const atomos = E.at.map((a, i) => { const m = bola(rA[i], mat(cor(a[0]))); const l = rotulo(a[0], { h: 0.36 }); m.add(l); const nuv = bola(rA[i] + 0.62, matNovo(ORIG[i], 0.09)); nuv.material.depthWrite = false; m.add(nuv); g.add(m); return m; });
  const viz = E.at.map(() => []); E.lig.forEach(([a, b]) => { viz[a].push(b); viz[b].push(a); });
  const ligs = E.lig.map(([a, b, n]) => ({ a, b, n, pares: Array.from({ length: n }, () => [bola(0.1, mat(ORIG[a], 1, 0.5)), bola(0.1, mat(ORIG[b], 1, 0.5))]) }));
  ligs.forEach(l => l.pares.forEach(pp => pp.forEach(e => g.add(e))));
  const iso = []; E.iso.forEach((k, i) => {
    if (!k) return; const d = viz[i].map(j => V().subVectors(pos0[j], pos0[i]).normalize());
    let dirs = [];
    if (d.length === 1) { const u = d[0].clone().negate(), p = perp(u), q = V().crossVectors(u, p);
      if (k === 1) dirs = [u]; else if (k === 2) dirs = [u.clone().multiplyScalar(0.5).addScaledVector(p, 0.866), u.clone().multiplyScalar(0.5).addScaledVector(p, -0.866)];
      else dirs = [0, 1, 2].map(j => u.clone().multiplyScalar(0.334).addScaledVector(p, 0.943 * Math.cos(j * 2.094)).addScaledVector(q, 0.943 * Math.sin(j * 2.094))); }
    else if (d.length) { const bis = d.reduce((s, v) => s.add(v), V()).negate().normalize(), nn = d.length >= 2 ? V().crossVectors(d[0], d[1]).normalize() : perp(bis);
      if (k === 1) dirs = [bis]; else dirs = [bis.clone().multiplyScalar(0.58).addScaledVector(nn, 0.81), bis.clone().multiplyScalar(0.58).addScaledVector(nn, -0.81)]; }
    dirs.forEach(dd => iso.push({ i, d: dd.normalize(), w: perp(dd), es: [bola(0.1, mat(ORIG[i], 1, 0.5)), bola(0.1, mat(ORIG[i], 1, 0.5))] }));
  });
  iso.forEach(o => o.es.forEach(e => g.add(e)));
  const nLig = E.lig.reduce((s, l) => s + l[2], 0), ordem = { 1: "simples", 2: "dupla", 3: "tripla" };
  const leg = `${E.f} · substância ${E.simples ? "simples (um só elemento)" : "composta (elementos diferentes)"}: ${E.txt} As cores mostram de qual átomo veio cada elétron.`;
  const m = MOLS.find(x => x.id === id);
  P.botao("↻ Formar de novo", () => { P.t = 0; });
  const pa = V(), pb = V(), u = V(), c = V(), tmp = V(), pre = V(), fin = V();
  return { fim: 3.8, raio: Math.max(...pos0.map(p => p.distanceTo(ctr))) + 1.6, legenda: leg,
    alt: `${leg} Animação: os átomos se aproximam e os elétrons de valência passam a formar ${nLig} par${nLig > 1 ? "es" : ""} compartilhado${nLig > 1 ? "s" : ""}.`,
    d2: m ? `<div class="c3d-lewis">${lewisSVG(m, m.resp[0], m.resp[1], avaliar(m, m.resp[0], m.resp[1]))}</div><p>${E.f}: ${E.lig.map(l => ordem[l[2]]).join(" e ")}.</p>` : null,
    passo(dt, t){
      const ap = faixa(t, 1.3, 3.3), sep = 1 + 0.95 * (1 - ap), rot = t * 0.9;
      const pos = pos0.map(p => tmp.copy(p).sub(ctr).multiplyScalar(sep).add(ctr).clone());
      atomos.forEach((a, i) => a.position.copy(pos[i]));
      ligs.forEach(l => {
        pa.copy(pos[l.a]); pb.copy(pos[l.b]); u.subVectors(pb, pa).normalize(); const p = perp(u), q = V().crossVectors(u, p);
        const f0 = V().subVectors(pos0[l.b], pos0[l.a]).normalize(), mid = V().addVectors(pos0[l.a], pos0[l.b]).multiplyScalar(0.5).sub(ctr).add(ctr);
        l.pares.forEach((pp, j) => {
          const th = rot + j * 2 * Math.PI / l.n, rho = l.n === 1 ? 0.13 : 0.4;
          c.copy(mid).addScaledVector(p, rho * Math.cos(th)).addScaledVector(q, rho * Math.sin(th));
          pp.forEach((e, s) => {
            const dono = s === 0 ? l.a : l.b, dir = s === 0 ? u : u.clone().negate(), off = (j - (l.n - 1) / 2) * 0.3;
            pre.copy(pos[dono]).addScaledVector(dir, rA[dono] + 0.2).addScaledVector(p, off);
            fin.copy(c).addScaledVector(f0, s === 0 ? -0.17 : 0.17);
            e.position.lerpVectors(pre, fin, ap);
          });
        });
      });
      iso.forEach(o => { const w2 = V().crossVectors(o.d, o.w), ang = t * 0.6, ww = o.w.clone().multiplyScalar(Math.cos(ang)).addScaledVector(w2, Math.sin(ang));
        const b = V().copy(pos[o.i]).addScaledVector(o.d, rA[o.i] + 0.22); o.es[0].position.copy(b).addScaledVector(ww, 0.11); o.es[1].position.copy(b).addScaledVector(ww, -0.11); });
      g.rotation.y = Math.sin(t * 0.25) * 0.6;
    } };
}

/* ---------- mar de elétrons ---------- */
export function cMetal(P, { el = "Cu", q = 1 } = {}){
  const nx = 6, ny = 3, nz = 3, a = 1.3, g = new THREE.Group(); P.add(g);
  const cat = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) { const m = bola(0.42, mat(cor(el))); const b = V((i - (nx - 1) / 2) * a, (j - (ny - 1) / 2) * a, (k - (nz - 1) / 2) * a); m.position.copy(b); g.add(m); cat.push({ m, b, j, f: (i * 7 + j * 3 + k) * 1.7 }); }
  const L = V(nx * a / 2, ny * a / 2, nz * a / 2), r = semente(5), els = [];
  for (let i = 0; i < 46 + 10 * (q - 1); i++) { const m = bola(0.1, E_VAL); m.position.set((r() * 2 - 1) * L.x, (r() * 2 - 1) * L.y, (r() * 2 - 1) * L.z); g.add(m); els.push({ m, v: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(1.1) }); }
  let pilha = false, martelo = false, quente = false, desl = 0;
  P.botao("🔋 Ligar a pilha", b => { pilha = b.getAttribute("aria-pressed") === "true"; }, { alterna: true });
  P.botao("🔨 Martelar", b => { martelo = b.getAttribute("aria-pressed") === "true"; }, { alterna: true });
  P.botao("🔥 Aquecer", b => { quente = b.getAttribute("aria-pressed") === "true"; }, { alterna: true });
  const nome = { Cu: "cobre", Al: "alumínio", Fe: "ferro", Na: "sódio" }[el] || el, ion = el + SUP[q];
  return { raio: 5.2, d2: el === "Cu" ? figura("metalica") : null,
    alt: `Mar de elétrons do ${nome}: cátions ${ion} organizados em camadas e elétrons livres (rosa) andando entre eles.`,
    passo(dt, t){
      desl += ((martelo ? a : 0) - desl) * Math.min(1, dt * 3 || (P.calmo ? 1 : 0));
      const amp = quente ? 0.13 : 0.03;
      cat.forEach(c => { c.m.position.copy(c.b); if (c.j === ny - 1) c.m.position.x += desl; c.m.position.x += amp * Math.sin(t * 9 + c.f); c.m.position.y += amp * Math.sin(t * 8 + c.f * 1.3); c.m.position.z += amp * Math.cos(t * 10 + c.f); });
      const vel = quente ? 2.2 : 1;
      els.forEach(e => { const p = e.m.position; p.addScaledVector(e.v, dt * vel); if (pilha) p.x += dt * 1.6;
        if (pilha) { if (p.x > L.x) p.x -= 2 * L.x; } else if (Math.abs(p.x) > L.x) { e.v.x *= -1; p.x = Math.sign(p.x) * L.x; }
        if (Math.abs(p.y) > L.y) { e.v.y *= -1; p.y = Math.sign(p.y) * L.y; } if (Math.abs(p.z) > L.z) { e.v.z *= -1; p.z = Math.sign(p.z) * L.z; } });
      g.rotation.y = -0.35 + Math.sin(t * 0.2) * 0.25;
      P.legenda(martelo ? `Martelando: a camada de cima desliza sobre a de baixo, mas o mar de elétrons continua unindo os cátions. O ${nome} amassa e vira lâmina ou fio, sem quebrar (maleável e dúctil).`
        : pilha ? `Pilha ligada: os elétrons livres andam todos para o mesmo lado. É a corrente elétrica: o ${nome} conduz eletricidade.`
        : quente ? `Aquecido: os cátions vibram mais e os elétrons livres passam essa energia adiante depressa. Por isso o metal conduz bem o calor.`
        : `Ligação metálica no ${nome}: cátions ${ion} em camadas e os elétrons de valência livres entre eles, o "mar de elétrons". Faça os três testes.`);
    } };
}

/* ---------- moléculas do GeoMol ---------- */
let DADOS = null;
export const moleculas = () => DADOS || (DADOS = fetch("../geometriamolecular/dados/moleculas.json").then(r => { if (!r.ok) throw new Error("sem os dados das moléculas"); return r.json(); }).then(d => { const a = Array.isArray(d) ? d : (d.moleculas || Object.values(d)); return Object.fromEntries(a.map(m => [m.id, m])); }));
const d3 = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
export const EXTRA = {
  o2: { id: "o2", formula: "O₂", nome: "oxigênio", atomos: [{ el: "O", pos: [-0.605, 0, 0], central: false, pares: 2 }, { el: "O", pos: [0.605, 0, 0], central: false, pares: 2 }], ligacoes: [{ a: 0, b: 1, ordem: 2 }],
    pares_isolados: [{ atomo: 0, dir: d3(-0.5, 0.866, 0), eletrons: 2 }, { atomo: 0, dir: d3(-0.5, -0.866, 0), eletrons: 2 }, { atomo: 1, dir: d3(0.5, 0.866, 0), eletrons: 2 }, { atomo: 1, dir: d3(0.5, -0.866, 0), eletrons: 2 }],
    angulos: [], centros: [], geo_molecular: { nome: "Linear" }, polaridade: { polar: false, dipolo_D: 0 } },
  nh4: { id: "nh4", formula: "NH₄⁺", nome: "íon amônio", carga: 1, atomos: [{ el: "N", pos: [0, 0, 0], central: true, pares: 0, fc: 1 }, ...[[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map(p => ({ el: "H", pos: d3(...p).map(v => v * 1.03), central: false, pares: 0 }))],
    ligacoes: [1, 2, 3, 4].map(b => ({ a: 0, b, ordem: 1 })), pares_isolados: [], angulos: [], centros: [{ atomo: 0, n: 4, E: 0, axe: "AX₄", geo_molecular: { nome: "Tetraédrica" } }],
    geo_molecular: { nome: "Tetraédrica" }, geo_eletronica: { nome: "Tetraédrica" }, polaridade: { polar: null } }
};
export const NOTA = {
  pcl5: "O fósforo fica com 10 elétrons ao redor (5 pares ligantes): camada expandida, espécie hipervalente.",
  sf6: "O enxofre fica com 12 elétrons ao redor (6 pares ligantes): hipervalente.",
  xef4: "O xenônio fica com 12 elétrons ao redor: 4 pares ligantes e 2 pares isolados, um em cima e outro embaixo. Até um gás nobre forma ligações.",
  bf3: "Octeto incompleto: o boro fica com só 6 elétrons ao redor (3 pares ligantes) e ainda assim a molécula é estável.",
  no2: "Número ímpar de elétrons (17 de valência): sobra um elétron desemparelhado no N. É um radical.",
  o2: "Pela regra do octeto, todos os elétrons do O₂ ficam em pares. Mas o O₂ é atraído por um ímã (paramagnético): tem 2 elétrons desemparelhados, o que só a teoria dos orbitais moleculares explica (módulo 11).",
  co2: "Linear, 180°: as duas polaridades das ligações C=O se anulam.", h2o: "Angular, 104,5°: os 2 pares isolados do O empurram as ligações.",
  nh3: "Piramidal, cerca de 107°: o par isolado do N fica no topo.", ch4: "Tetraédrica, 109,5°: quatro ligações iguais o mais longe possível.",
  ccl4: "Tetraédrica e apolar: as quatro polaridades se anulam.", chcl3: "Tetraédrica, mas polar: um H no lugar de um Cl desfaz a simetria.",
  "co3-2": "Trigonal plana: a ligação dupla se reparte entre os três O (ressonância).", o3: "Angular, com ressonância: a ligação dupla se reparte entre os dois lados. O ozônio filtra a radiação ultravioleta."
};
export function cMol(P, { id, term = false, dipolo = false, repulsao = false, poliedro = false, nota = "" }){
  return moleculas().catch(() => ({})).then(D => {
    const mol = EXTRA[id] || D[id];
    if (!mol) throw new Error("molécula " + id + " indisponível sem internet");
    const ter = term || !!EXTRA[id] && id === "o2";
    const op = { pares: true, paresTerminais: ter, angulos: false, rotulos: true, dipolo, poliedro: "nenhum", estilo: "bolas" };
    const pivo = new THREE.Group(); P.add(pivo);
    const montar = () => { pivo.clear(); pivo.add(construirGrupo(mol, op)); };
    montar();
    const fake = { mol, pivo, anim: null, pararAnimacao(){ this.anim = null; }, reconstruir: montar };
    const geo = mol.geo_molecular ? mol.geo_molecular.nome.toLowerCase() : "", pol = mol.polaridade ? (mol.polaridade.polar === null ? "íon (polaridade de molécula não se aplica)" : mol.polaridade.polar ? `polar${mol.polaridade.dipolo_D != null ? `, μ = ${String(mol.polaridade.dipolo_D).replace(".", ",")} D` : ""}` : "apolar") : "";
    const legenda = `${mol.formula} · ${mol.nome}${geo ? `: geometria ${geo}` : ""}${pol ? `, ${pol}` : ""}. ${nota || NOTA[id] || ""}`;
    P.botao("📐 Ângulos", b => { op.angulos = b.getAttribute("aria-pressed") === "true" ? "medido" : false; montar(); }, { alterna: true });
    if (!ter) P.botao("•• Pares dos átomos de fora", b => { op.paresTerminais = b.getAttribute("aria-pressed") === "true"; montar(); }, { alterna: true });
    if (dipolo) P.botao("➜ Setas de polaridade", b => { op.dipolo = b.getAttribute("aria-pressed") !== "true"; montar(); }, { alterna: true });
    if (poliedro) P.botao("◇ Poliedro", b => { op.poliedro = b.getAttribute("aria-pressed") === "true" ? "molecular" : "nenhum"; montar(); }, { alterna: true });
    P.botao("⚪ Modelo", b => { op.estilo = { bolas: "espaco", espaco: "palitos", palitos: "bolas" }[op.estilo]; b.textContent = { bolas: "⚪ Bolas e varetas", espaco: "🔴 Preenchimento", palitos: "╱ Varetas" }[op.estilo]; montar(); });
    if (repulsao && mol.centros && mol.centros.length) P.botao("🧲 Ver a repulsão dos pares", () => { Visor.prototype.animarRepulsao.call(fake, { aoLegenda: x => P.legenda(x), aoFim(){} }); });
    return { legenda, alt: descricao(mol) + " " + (NOTA[id] || ""), raio: 3.2,
      passo(dt){ if (fake.anim) fake.anim.passo(); pivo.rotation.y += dt * 0.35; },
      desmontar(){ fake.anim = null; } };
  });
}
