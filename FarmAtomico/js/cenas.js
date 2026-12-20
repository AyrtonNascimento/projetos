/* =========================================================
   Farm Atômico · cenas 3D da Jornada
   Modelos atômicos (ilustrações 3D com materiais físicos) e experimentos interativos:
   divisão da matéria, reação de Dalton, tubo de raios catódicos, lâmina de ouro (com zoom atômico),
   teste de chama/espectro, descoberta do nêutron e dupla fenda. Unidades arbitrárias; as escalas
   que não são reais vêm avisadas na descrição.
   ========================================================= */
import { THREE, brilho, rotulo, matBola, matMetal, matVidro, matBrilhante, esfera, texPonto } from "./cena3d.js?v=20261220a";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const suave = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const COR = { proton: 0xff4d5e, neutron: 0xb8c4d0, eletron: 0x37b7ff, alfa: 0xffa53d, ouro: 0xffc94a };

/* ---------- peças ---------- */
function particula(cor, r = 0.12, halo = 3.2, intens = 1.2){
  const g = new THREE.Group();
  g.add(new THREE.Mesh(esfera(r, 20), matBrilhante(cor, Math.min(0.7, intens * 0.45))));
  g.add(brilho(cor, r * halo, 0.55));
  return g;
}
/* núcleo com prótons e nêutrons empacotados (posições numa espiral de Fibonacci em camadas) */
export function nucleo(Z, N, raioP = 0.22, { rotulos = false } = {}){
  const g = new THREE.Group(), n = Z + N;
  const tipos = []; for (let i = 0; i < n; i++) tipos.push(i < Z ? "p" : "n");
  // intercala prótons e nêutrons
  tipos.sort(() => Math.random() - 0.5);
  const R = raioP * Math.cbrt(n) * 1.05;
  const mP = matBola(COR.proton, { roughness: 0.3 }), mN = matBola(COR.neutron, { roughness: 0.35 });
  for (let i = 0; i < n; i++) {
    const f = n === 1 ? 0 : Math.cbrt((i + 0.5) / n) * R;
    const y = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - y * y), a = i * 2.39996;
    const m = new THREE.Mesh(esfera(raioP, 24), tipos[i] === "p" ? mP : mN);
    m.position.set(Math.cos(a) * rr * f, y * f, Math.sin(a) * rr * f);
    g.add(m);
    if (rotulos && n <= 4) { const s = rotulo(tipos[i] === "p" ? "p⁺" : "n⁰", { tamanho: 0.2 }); s.position.copy(m.position).multiplyScalar(1.6).add(V(0, raioP * 1.6, 0)); g.add(s); }
  }
  g.add(brilho(0xffb090, R * 6, 0.35));
  return g;
}
function anelOrbita(raio, cor = 0x7cc7ff, opac = 0.55, tubo = 0.012){
  return new THREE.Mesh(new THREE.TorusGeometry(raio, tubo, 8, 160), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: opac, blending: THREE.AdditiveBlending, depthWrite: false }));
}
/* textura de bola de bilhar com o símbolo do elemento */
function texBilhar(cor, simbolo){
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = cor; g.fillRect(0, 0, 512, 256);
  [128, 384].forEach(x => { g.fillStyle = "#fff"; g.beginPath(); g.arc(x, 128, 50, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#111"; g.font = "900 62px Roboto, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(simbolo, x, 132); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const ELEM_DALTON = { H: { cor: "#f4f4f4", r: 0.55 }, O: { cor: "#e0303a", r: 0.8 }, C: { cor: "#2b2b2b", r: 0.75 }, N: { cor: "#2f5bd8", r: 0.78 } };
function bolaDalton(sim){
  const e = ELEM_DALTON[sim];
  return new THREE.Mesh(esfera(e.r, 48), matBola(0xffffff, { map: texBilhar(e.cor, sim) }));
}
/* distribuição em camadas (modelo de Bohr) para os primeiros elementos */
const CAMADAS = { H: [1], He: [2], Li: [2, 1], Be: [2, 2], B: [2, 3], C: [2, 4], N: [2, 5], O: [2, 6], F: [2, 7], Ne: [2, 8], Na: [2, 8, 1], Mg: [2, 8, 2], Al: [2, 8, 3], Cl: [2, 8, 7],
  K: [2, 8, 8, 1], Ca: [2, 8, 8, 2], Cu: [2, 8, 18, 1], Sr: [2, 8, 18, 8, 2], Ba: [2, 8, 18, 18, 8, 2] };
const Z_DE = { H: 1, He: 2, Li: 3, Be: 4, B: 5, C: 6, N: 7, O: 8, F: 9, Ne: 10, Na: 11, Mg: 12, Al: 13, Cl: 17, K: 19, Ca: 20, Cu: 29, Sr: 38, Ba: 56 };

/* comprimento de onda (nm) → cor */
export function corOnda(nm){
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = -(nm - 440) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else r = 1;
  const f = nm < 420 ? 0.35 + 0.65 * (nm - 380) / 40 : nm > 700 ? 0.35 + 0.65 * (780 - nm) / 80 : 1;
  return new THREE.Color(Math.max(0, r * f), Math.max(0, g * f), Math.max(0, b * f));
}

/* =========================================================
   MODELOS
   ========================================================= */
export const MODELOS = {
  /* átomos de formas diferentes flutuando no vazio */
  democrito(){
    const g = new THREE.Group();
    const formas = [new THREE.SphereGeometry(0.7, 40, 30), new THREE.IcosahedronGeometry(0.75, 0), new THREE.TetrahedronGeometry(0.85, 0), new THREE.OctahedronGeometry(0.8, 0), new THREE.TorusKnotGeometry(0.45, 0.16, 90, 12), new THREE.DodecahedronGeometry(0.7, 0)];
    const cores = [0xf6c453, 0xd9b26b, 0xe8d6a8, 0xc48a3a, 0xf0a860, 0xbfa77a];
    const itens = formas.map((f, i) => {
      const m = new THREE.Mesh(f, new THREE.MeshPhysicalMaterial({ color: cores[i], roughness: 0.35, metalness: 0.55, clearcoat: 0.6 }));
      const a = i / formas.length * Math.PI * 2;
      m.userData.base = V(Math.cos(a) * 2.6, Math.sin(a * 2) * 0.8, Math.sin(a) * 2.6); m.position.copy(m.userData.base);
      g.add(m); return m;
    });
    const r = rotulo("átomos e vazio", { tamanho: 0.4 }); r.position.set(0, 2.6, 0); g.add(r);
    return { grupo: g, cam: [0, 2.5, 9], raio: 3.5, descricao: "Ilustração do atomismo grego: átomos de formas diferentes, indivisíveis, flutuando no vazio.",
      atualizar(dt, t){ itens.forEach((m, i) => { m.rotation.x += dt * (0.3 + i * 0.05); m.rotation.y += dt * 0.4; m.position.y = m.userData.base.y + Math.sin(t + i) * 0.25; }); g.rotation.y += dt * 0.15; } };
  },

  /* bolas de bilhar maciças */
  dalton(){
    const g = new THREE.Group();
    const lista = ["H", "O", "C", "N"].map((s, i) => { const b = bolaDalton(s); b.position.set((i - 1.5) * 2.1, 0, 0); g.add(b);
      const r = rotulo({ H: "hidrogênio", O: "oxigênio", C: "carbono", N: "nitrogênio" }[s], { tamanho: 0.28 }); r.position.set(b.position.x, -1.35, 0); g.add(r); return b; });
    const mesa = new THREE.Mesh(new THREE.CircleGeometry(5.5, 64), new THREE.MeshStandardMaterial({ color: 0x0d6b47, roughness: 0.95 })); mesa.rotation.x = -Math.PI / 2; mesa.position.y = -0.85; g.add(mesa);
    return { grupo: g, cam: [0, 3, 8.5], raio: 4.5, descricao: "Modelo de Dalton: átomos como esferas maciças e indivisíveis, como bolas de bilhar. Cada elemento tem seu tipo de átomo, com massa e tamanho próprios.",
      atualizar(dt){ lista.forEach((b, i) => { b.rotation.y += dt * (0.5 + i * 0.1); b.rotation.x += dt * 0.2; }); } };
  },

  /* esfera positiva com elétrons incrustados */
  thomson(o = {}){
    const g = new THREE.Group();
    const massa = new THREE.Mesh(esfera(2, 64), new THREE.MeshPhysicalMaterial({ color: 0xff8fb1, roughness: 0.35, transparent: true, opacity: o.estatico ? 0.6 : 0.42, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }));
    g.add(massa); g.add(brilho(0xff6f9a, 6, 0.35));
    const els = [];
    const n = 12;
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - y * y), a = i * 2.39996, f = 1.25 + (i % 3) * 0.2;
      const e = o.estatico ? new THREE.Mesh(esfera(0.17, 20), matBrilhante(COR.eletron, 0.8)) : particula(COR.eletron, 0.17, 3, 1);
      e.userData.base = V(Math.cos(a) * rr * f, y * f, Math.sin(a) * rr * f); e.position.copy(e.userData.base);
      g.add(e); els.push(e);
      if (!o.estatico && i % 4 === 0) { const s = rotulo("e⁻", { tamanho: 0.22, borda: "rgba(55,183,255,.9)" }); s.position.copy(e.userData.base).add(V(0, 0.32, 0)); e.add(s); s.position.set(0, 0.34, 0); }
    }
    if (!o.estatico) for (let i = 0; i < 10; i++) { const s = rotulo("+", { tamanho: 0.22, fundo: "rgba(120,20,50,.7)", borda: null }); const a = i * 1.7; s.position.set(Math.cos(a) * 0.9, Math.sin(i * 2.1) * 0.9, Math.sin(a) * 0.9); g.add(s); }
    const r = rotulo("massa positiva + elétrons (−)", { tamanho: 0.32 }); r.position.set(0, 2.7, 0); if (!o.estatico) g.add(r);
    return { grupo: g, cam: [0, 1.5, 8], raio: 2.8, descricao: "Modelo de Thomson, o pudim de passas: uma esfera de carga positiva com elétrons negativos espalhados, como passas num pudim. O átomo é neutro.",
      atualizar(dt, t){ els.forEach((e, i) => { const b = e.userData.base; e.position.set(b.x + Math.sin(t * 3 + i) * 0.05, b.y + Math.cos(t * 2.6 + i * 2) * 0.05, b.z + Math.sin(t * 2.2 + i * 3) * 0.05); }); g.rotation.y += dt * 0.2; } };
  },

  /* núcleo minúsculo + elétrons em órbitas elípticas */
  rutherford(o = {}){
    const g = new THREE.Group();
    const nuc = nucleo(4, 5, 0.12); g.add(nuc);
    const orbs = [[3.4, 2.2, 0.3, 0], [3.0, 2.6, 1.2, 1.1], [3.8, 1.9, -0.9, 2.2]].map(([a, b, inc, rot], i) => {
      const piv = new THREE.Group(); piv.rotation.set(inc, rot, 0); g.add(piv);
      const curva = new THREE.EllipseCurve(0, 0, a, b, 0, Math.PI * 2);
      const linha = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curva.getPoints(160).map(p => V(p.x, 0, p.y))), new THREE.LineBasicMaterial({ color: 0x7cc7ff, transparent: true, opacity: 0.45 }));
      if (!o.estatico) piv.add(linha);
      const e = o.estatico ? new THREE.Mesh(esfera(0.14, 16), matBrilhante(COR.eletron, 0.8)) : particula(COR.eletron, 0.14, 3.4);
      piv.add(e); return { piv, e, a, b, fase: i * 2.1, vel: 1.1 - i * 0.15 };
    });
    if (!o.estatico) { const r = rotulo("núcleo (+), muito pequeno", { tamanho: 0.28 }); r.position.set(0, 0.75, 0); g.add(r);
      const r2 = rotulo("eletrosfera: quase tudo é vazio", { tamanho: 0.28 }); r2.position.set(0, 3.2, 0); g.add(r2); }
    return { grupo: g, cam: [0, 3, 10], raio: 4, descricao: "Modelo de Rutherford: um núcleo positivo, pequeno e denso, no centro, e elétrons girando ao redor. Na ilustração o núcleo está muito aumentado: na realidade ele é de 10 mil a 100 mil vezes menor que o átomo.",
      atualizar(dt, t){ orbs.forEach(o => { const a = t * o.vel + o.fase; o.e.position.set(Math.cos(a) * o.a, 0, Math.sin(a) * o.b); }); nuc.rotation.y += dt * 0.6; } };
  },

  /* níveis de energia quantizados (Bohr) */
  bohr(o = {}){ return atomoBohr(o.elemento || "Na", o); },

  /* núcleo completo: prótons + nêutrons */
  chadwick(o = {}){
    const Z = o.Z ?? 6, N = o.N ?? 6;
    const g = new THREE.Group(); const nuc = nucleo(Z, N, 0.42, { rotulos: true }); g.add(nuc);
    if (!o.estatico) { const r = rotulo(`${Z} prótons (vermelho) + ${N} nêutrons (cinza)`, { tamanho: 0.32 }); r.position.set(0, Math.cbrt(Z + N) * 0.5 + 1.1, 0); g.add(r); }
    return { grupo: g, cam: [0, 1, 7], raio: 2.5, descricao: `Núcleo atômico com ${Z} prótons, de carga positiva, e ${N} nêutrons, sem carga. Número de massa A = ${Z + N}.`,
      atualizar(dt){ nuc.rotation.y += dt * 0.35; nuc.rotation.x += dt * 0.1; } };
  },

  /* nuvem de probabilidade de orbitais do hidrogênio */
  quantico(o = {}){ return nuvemOrbital(o.orbital || "2p", o); }
};

/* ---------- átomo de Bohr com saltos e fótons ---------- */
export function atomoBohr(sim = "Na", o = {}){
  const g = new THREE.Group(), camadas = CAMADAS[sim] || [1];
  const Z = Z_DE[sim] || 1;
  g.add(nucleo(Math.min(Z, 12), Math.min(Z, 12) + (Z > 1 ? 1 : 0), 0.15));
  const raio = n => 0.95 + n * 0.72;
  const letras = "KLMNOP";
  const els = [];
  camadas.forEach((qtd, n) => {
    const anel = anelOrbita(raio(n), 0x7cc7ff, 0.5, 0.014); anel.rotation.x = Math.PI / 2; g.add(anel);
    if (!o.estatico) { const s = rotulo(`${letras[n]} (n=${n + 1})`, { tamanho: 0.2 }); s.position.set(raio(n) + 0.05, 0.22, 0); g.add(s); }
    for (let i = 0; i < qtd; i++) {
      const e = o.estatico ? new THREE.Mesh(esfera(0.1, 12), matBrilhante(COR.eletron, 0.8)) : particula(COR.eletron, 0.1, 3.2);
      e.userData = { n, fase: i / qtd * Math.PI * 2, nAtual: n }; g.add(e); els.push(e);
    }
  });
  // nível vazio extra para onde o elétron excitado salta
  const extra = anelOrbita(raio(camadas.length), 0x7cc7ff, 0.22, 0.01); extra.rotation.x = Math.PI / 2; g.add(extra);
  const fotons = [];
  let salto = null;
  const cena = {
    grupo: g, cam: [0, 3.2, 3.6 + camadas.length * 1.2], raio: raio(camadas.length) + 0.5, cor: 0xffd166,
    descricao: `Modelo de Rutherford-Bohr do ${sim}: núcleo no centro e elétrons em níveis de energia (camadas ${camadas.map((q, i) => letras[i] + " = " + q).join(", ")}).`,
    /* excita o elétron mais externo e, ao voltar, emite um fóton da cor dada */
    saltar(cor = 0xffd166, de = null, para = null){
      if (salto) return false;
      const e = els[els.length - 1]; if (!e) return false;
      const n0 = de ?? e.userData.n, n1 = para ?? Math.min(camadas.length, n0 + 1 + (Math.random() < 0.4 ? 1 : 0));
      salto = { e, n0, n1, t: 0, cor };
      return true;
    },
    atualizar(dt, t){
      els.forEach(e => {
        const u = e.userData, r = raio(u.nAtual);
        const a = t * (1.6 / (1 + u.nAtual * 0.6)) + u.fase;
        e.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      });
      if (salto) {
        salto.t += dt; const s = salto, u = s.e.userData;
        if (s.t < 0.5) u.nAtual = s.n0 + (s.n1 - s.n0) * suave(s.t / 0.5);           // sobe (absorve energia)
        else if (s.t < 1.4) u.nAtual = s.n1;                                           // fica excitado
        else if (s.t < 1.7) u.nAtual = s.n1 + (s.n0 - s.n1) * suave((s.t - 1.4) / 0.3); // volta
        else {
          u.nAtual = s.n0;
          const f = particula(s.cor, 0.13, 5, 2); f.position.copy(s.e.position);
          const d = s.e.position.clone().setY(0).normalize(); d.y = (Math.random() - 0.5) * 0.6;
          f.userData = { v: d.normalize().multiplyScalar(5), vida: 0 }; g.add(f); fotons.push(f);
          salto = null;
        }
      }
      for (let i = fotons.length - 1; i >= 0; i--) {
        const f = fotons[i]; f.userData.vida += dt; f.position.addScaledVector(f.userData.v, dt);
        f.scale.setScalar(1 + Math.sin(f.userData.vida * 30) * 0.15);
        if (f.userData.vida > 2.2) { g.remove(f); fotons.splice(i, 1); }
      }
      if (!o.parado) g.rotation.y += dt * 0.05;
    }
  };
  return cena;
}

/* ---------- orbitais (amostragem de |ψ|² do hidrogênio) ---------- */
const ORBITAIS = {
  "1s": { L: 6, f: (x, y, z, r) => Math.exp(-r) },
  "2s": { L: 14, f: (x, y, z, r) => (2 - r) * Math.exp(-r / 2) },
  "2p": { L: 14, f: (x, y, z, r) => z * Math.exp(-r / 2) },
  "3p": { L: 24, f: (x, y, z, r) => (6 - r) * z * Math.exp(-r / 3) },
  "3d": { L: 22, f: (x, y, z, r) => (3 * z * z - r * r) * Math.exp(-r / 3) },
  "3dxy": { L: 22, f: (x, y, z, r) => x * y * Math.exp(-r / 3) }
};
export const NOMES_ORBITAL = { "1s": "1s (esfera)", "2s": "2s (duas esferas)", "2p": "2p (halteres)", "3p": "3p", "3d": "3d z² (halter + anel)", "3dxy": "3d xy (trevo)" };
export function nuvemOrbital(tipo = "2p", o = {}){
  const O = ORBITAIS[tipo] || ORBITAIS["2p"], n = o.estatico ? 450 : 14000, L = O.L;
  let max = 0;
  for (let i = 0; i < 6000; i++) { const x = (Math.random() * 2 - 1) * L, y = (Math.random() * 2 - 1) * L, z = (Math.random() * 2 - 1) * L; const v = O.f(x, y, z, Math.hypot(x, y, z)); max = Math.max(max, v * v); }
  const pos = [], cor = [], cP = new THREE.Color(0x4fb4ff), cN = new THREE.Color(0xffa04f), esc = 3.4 / L;
  let tentativas = 0;
  while (pos.length / 3 < n && tentativas++ < 4e6) {
    const x = (Math.random() * 2 - 1) * L, y = (Math.random() * 2 - 1) * L, z = (Math.random() * 2 - 1) * L;
    const v = O.f(x, y, z, Math.hypot(x, y, z));
    if (Math.random() * max * 0.9 < v * v) { pos.push(x * esc, z * esc, y * esc); const c = v >= 0 ? cP : cN; cor.push(c.r, c.g, c.b); }
  }
  const g = new THREE.Group();
  if (o.estatico) {
    const mP = matBrilhante(0x4fb4ff, 0.6), mN = matBrilhante(0xffa04f, 0.6), ge = new THREE.SphereGeometry(0.05, 6, 4);
    for (let i = 0; i < pos.length; i += 3) { const m = new THREE.Mesh(ge, cor[i] > 0.5 ? mN : mP); m.position.set(pos[i], pos[i + 1], pos[i + 2]); g.add(m); }
  } else {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(cor, 3));
    g.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, map: texPonto(), vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })));
    const r = rotulo("orbital " + (NOMES_ORBITAL[tipo] || tipo), { tamanho: 0.32 }); r.position.set(0, 3.9, 0); g.add(r);
  }
  g.add(new THREE.Mesh(esfera(0.08, 16), matBrilhante(0xff6070, 1.5))); g.add(brilho(0xff6070, 0.6, 0.8));
  return { grupo: g, cam: [5, 3, 8], raio: 3.6, descricao: `Orbital ${NOMES_ORBITAL[tipo] || tipo} do átomo de hidrogênio. Cada ponto é um lugar onde o elétron poderia ser encontrado: onde há mais pontos, a probabilidade é maior. Azul e laranja indicam os sinais opostos da função de onda.`,
    atualizar(dt){ g.rotation.y += dt * 0.25; } };
}

/* =========================================================
   EXPERIMENTOS (cada um devolve a cena + métodos de controle)
   ========================================================= */
export const EXPERIMENTOS = {
  /* ---------- Demócrito: cortar o ouro ---------- */
  divisao(){
    const g = new THREE.Group(), mOuro = matMetal(COR.ouro, { roughness: 0.22 });
    let cubos = [], estado = { cortes: 0, anim: 1 }, rede = null;
    const montar = () => {
      cubos.forEach(c => g.remove(c)); cubos = [];
      if (rede) { g.remove(rede); rede = null; }
      if (estado.cortes >= 25) {
        rede = new THREE.Group();
        const m = matMetal(COR.ouro, { roughness: 0.18 });
        for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) {
          [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]].forEach(([a, b, c]) => { const px = x + a, py = y + b, pz = z + c; if (Math.max(Math.abs(px), Math.abs(py), Math.abs(pz)) > 2) return;
            const s = new THREE.Mesh(esfera(0.34, 24), m); s.position.set(px * 0.95, py * 0.95, pz * 0.95); rede.add(s); });
        }
        g.add(rede); return;
      }
      for (let i = 0; i < 8; i++) {
        const c = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), mOuro);
        c.userData.dir = V(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1); g.add(c); cubos.push(c);
      }
    };
    montar();
    const cena = {
      grupo: g, cam: [4, 3.5, 7], raio: 3.5, estado,
      descricao: "Um cubo de ouro sendo cortado ao meio nas três direções, várias vezes. A cada corte o tamanho cai pela metade.",
      cortar(){ if (estado.cortes >= 25) return; estado.cortes++; estado.anim = 0; montar(); },
      reiniciar(){ estado.cortes = 0; estado.anim = 1; montar(); },
      atualizar(dt){
        if (estado.anim < 1) estado.anim = Math.min(1, estado.anim + dt * 0.8);
        const a = suave(estado.anim);
        cubos.forEach((c, i) => {
          const foco = i === 7;
          c.position.copy(c.userData.dir).multiplyScalar(0.75); c.scale.setScalar(1);
          if (estado.cortes === 0) return;
          c.position.multiplyScalar(1 + Math.min(1, a * 2) * 0.45); // fase 1: os 8 pedaços se separam
          if (a > 0.5) { const k = (a - 0.5) * 2; // fase 2: aproxima o pedaço da frente; os outros somem
            if (foco) { c.position.lerp(V(0, 0, 0), k); c.scale.setScalar(1 + k); } else c.scale.setScalar(Math.max(0.001, 1 - k)); }
        });
        if (rede) rede.rotation.y += dt * 0.2; else g.rotation.y += dt * 0.15;
      }
    };
    return cena;
  },

  /* ---------- Dalton: 2 H2 + O2 → 2 H2O ---------- */
  reacao(){
    const g = new THREE.Group();
    const d = 0.95;
    const atomos = [
      ["H", [-3.2, 1.6, 0], [-2.2, 0.75, 0]], ["H", [-3.2 + d, 1.6, 0], [-0.6, 0.75, 0]],
      ["H", [-3.2, -1.6, 0], [1.3, 0.75, 0]], ["H", [-3.2 + d, -1.6, 0], [2.9, 0.75, 0]],
      ["O", [1.6, 0, 0], [-1.4, 0, 0]], ["O", [1.6 + 1.3, 0, 0], [2.1, 0, 0]]
    ].map(([s, a, b]) => { const m = bolaDalton(s); m.scale.setScalar(0.8); m.userData = { a: V(...a), b: V(...b) }; m.position.copy(m.userData.a); g.add(m); return m; });
    const rotA = rotulo("2 H₂  +  O₂", { tamanho: 0.42 }); rotA.position.set(0, 2.9, 0); g.add(rotA);
    const rotB = rotulo("2 H₂O", { tamanho: 0.42 }); rotB.position.set(0, 2.9, 0); rotB.visible = false; g.add(rotB);
    let alvo = 0, p = 0;
    return { grupo: g, cam: [0, 1.5, 9.5], raio: 4,
      descricao: "Reação entre hidrogênio e oxigênio formando água. Os mesmos 4 átomos de hidrogênio e 2 de oxigênio aparecem antes e depois: eles só trocam de parceiro.",
      reagir(){ alvo = alvo ? 0 : 1; return alvo; },
      atualizar(dt, t){
        p += (alvo - p) * Math.min(1, dt * 1.8);
        atomos.forEach((m, i) => { m.position.lerpVectors(m.userData.a, m.userData.b, suave(p)); m.position.z = Math.sin(Math.PI * suave(p)) * (i % 2 ? 1.2 : -1.2); m.rotation.y += dt * 0.6; });
        rotA.visible = p < 0.5; rotB.visible = p >= 0.5;
        g.rotation.y = Math.sin(t * 0.3) * 0.25;
      } };
  },

  /* ---------- Thomson: tubo de raios catódicos ---------- */
  catodico(){
    const g = new THREE.Group();
    const tubo = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 8.4, 48, 1, true), matVidro()); tubo.rotation.z = Math.PI / 2; g.add(tubo);
    const bulbo = new THREE.Mesh(new THREE.SphereGeometry(1.15, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), matVidro()); bulbo.rotation.z = -Math.PI / 2; bulbo.position.x = -4.2; g.add(bulbo);
    const catodo = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 40), matMetal(0x9aa6b2)); catodo.rotation.z = Math.PI / 2; catodo.position.x = -3.9; g.add(catodo);
    const anodo = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.13, 16, 48), matMetal(0xd9a066)); anodo.rotation.y = Math.PI / 2; anodo.position.x = -2.5; g.add(anodo);
    const fio = (x, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8), matMetal(0x777777)); m.position.set(x, y, 0); return m; };
    g.add(fio(-3.9, -1.2), fio(-2.5, -1.2));
    const placaGeo = new THREE.BoxGeometry(2.1, 0.06, 0.9);
    const pSup = new THREE.Mesh(placaGeo, matMetal(0xb0b8c0)), pInf = new THREE.Mesh(placaGeo, matMetal(0xb0b8c0));
    pSup.position.set(0, 0.62, 0); pInf.position.set(0, -0.62, 0); g.add(pSup, pInf);
    const sSup = rotulo("0", { tamanho: 0.3 }), sInf = rotulo("0", { tamanho: 0.3 }); sSup.position.set(0, 0.95, 0); sInf.position.set(0, -0.95, 0); g.add(sSup, sInf);
    const tela = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), new THREE.MeshStandardMaterial({ color: 0x113322, emissive: 0x0a3a22, emissiveIntensity: 0.6, side: THREE.DoubleSide })); tela.rotation.y = -Math.PI / 2; tela.position.x = 4.18; g.add(tela);
    const ponto = brilho(0x6dff9e, 0.9, 1); ponto.position.x = 4.15; g.add(ponto);
    // ímã (fora do tubo)
    const ima = new THREE.Group();
    const polo = (cor, z, txt) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.5), matBola(cor, { roughness: 0.4 })); m.position.set(2.4, 0, z); const r = rotulo(txt, { tamanho: 0.3 }); r.position.set(2.4, 0.7, z); ima.add(m, r); };
    polo(0xd8323c, 1.6, "N"); polo(0x2f63d8, -1.6, "S"); g.add(ima);
    const rotulos = [["cátodo (−)", -3.9, -1.7], ["ânodo (+)", -2.5, -1.7], ["tela fluorescente", 4.2, -1.45]].map(([t, x, y]) => { const r = rotulo(t, { tamanho: 0.26 }); r.position.set(x, y, 0); g.add(r); return r; });
    void rotulos;
    // feixe
    const N = 160, pos = new Float32Array(N * 3), fase = new Float32Array(N).map(() => Math.random());
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const feixe = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.12, map: texPonto(), color: 0x7fd0ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(feixe);
    const rastro = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x55bbff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending })); g.add(rastro);
    const est = { tensao: 70, E: 0, B: 0 };
    let caminho = [], fim = null;
    const calcular = () => {
      caminho = []; fim = { tipo: "tela", y: 0 };
      if (est.tensao <= 0) return;
      const v2 = 0.4 + est.tensao / 100 * 1.6; // energia do feixe
      let x = -3.85, y = 0, vy = 0; const dx = 0.04;
      while (x < 4.15) {
        let ay = 0;
        if (x > -1.05 && x < 1.05) ay += 0.2 * est.E / 100 / v2; // elétron atraído pela placa positiva (E>0: placa de cima +)
        if (x > 1.8 && x < 3.0) ay += 0.9 * est.B / 100 / Math.sqrt(v2); // força magnética
        vy += ay * dx; y += vy * dx; x += dx;
        caminho.push(V(x, y, 0));
        if (x > -1.05 && x < 1.05 && Math.abs(y) > 0.58) { fim = { tipo: "placa", y }; break; }
        if (Math.abs(y) > 1.1) { fim = { tipo: "vidro", y }; break; }
      }
      if (fim.tipo === "tela") fim.y = y;
      rastro.geometry.dispose(); rastro.geometry = new THREE.BufferGeometry().setFromPoints(caminho);
    };
    calcular();
    const cena = {
      grupo: g, cam: [0, 2.2, 9.5], raio: 4.6, est,
      descricao: "Tubo de raios catódicos: tubo de vidro com o cátodo à esquerda, o ânodo, duas placas elétricas no meio, um ímã do lado de fora e uma tela fluorescente à direita, onde o feixe de elétrons acende um ponto verde.",
      definir(k, v){ est[k] = v; calcular(); },
      leitura(){ return { ...fim, tensao: est.tensao, E: est.E, B: est.B }; },
      atualizar(dt, t){
        const lig = est.tensao > 0 && caminho.length > 1;
        feixe.visible = rastro.visible = lig;
        ponto.visible = lig && fim.tipo === "tela";
        if (ponto.visible) { ponto.position.y = fim.y; ponto.scale.setScalar(0.8 + Math.sin(t * 20) * 0.08); }
        tela.material.emissiveIntensity = ponto.visible ? 0.9 : 0.4;
        if (lig) {
          const vel = 0.25 + est.tensao / 100 * 0.6;
          for (let i = 0; i < N; i++) { const f = (fase[i] + t * vel) % 1, p = caminho[Math.min(caminho.length - 1, f * caminho.length | 0)]; pos[i * 3] = p.x; pos[i * 3 + 1] = p.y + (Math.random() - 0.5) * 0.03; pos[i * 3 + 2] = (Math.random() - 0.5) * 0.03; }
          geo.attributes.position.needsUpdate = true;
        }
        pSup.material.emissive?.setHex(est.E > 0 ? 0x661018 : est.E < 0 ? 0x10206a : 0);
        pInf.material.emissive?.setHex(est.E < 0 ? 0x661018 : est.E > 0 ? 0x10206a : 0);
        ima.visible = est.B !== 0;
      },
      sinais(){ return [est.E > 0 ? "+" : est.E < 0 ? "−" : "0", est.E < 0 ? "+" : est.E > 0 ? "−" : "0"]; }
    };
    pSup.material = pSup.material.clone(); pInf.material = pInf.material.clone();
    const atualizarSinais = () => { const [a, b] = cena.sinais(); g.remove(sSup, sInf);
      const n1 = rotulo(a === "0" ? "placa neutra" : `placa ${a}`, { tamanho: 0.28, borda: a === "+" ? "#ff5d6c" : a === "−" ? "#5d8cff" : undefined });
      const n2 = rotulo(b === "0" ? "placa neutra" : `placa ${b}`, { tamanho: 0.28, borda: b === "+" ? "#ff5d6c" : b === "−" ? "#5d8cff" : undefined });
      n1.position.set(0, 0.95, 0.6); n2.position.set(0, -0.95, 0.6); g.add(n1, n2); cena._s = [n1, n2]; };
    const def = cena.definir; cena.definir = (k, v) => { def(k, v); if (k === "E") { if (cena._s) g.remove(...cena._s); atualizarSinais(); } };
    atualizarSinais();
    return cena;
  },

  /* ---------- Rutherford: lâmina de ouro (visão do laboratório + zoom atômico) ---------- */
  lamina(){
    const g = new THREE.Group(), lab = new THREE.Group(), micro = new THREE.Group(); g.add(lab, micro);
    // laboratório
    const caixa = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 1), new THREE.MeshStandardMaterial({ color: 0x4a4f57, roughness: 0.7, metalness: 0.3 })); caixa.position.x = -5; lab.add(caixa);
    const fonte = brilho(0xff8a2a, 0.6, 1); fonte.position.set(-4.4, 0, 0); lab.add(fonte);
    const folha = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.8, 1.8), matMetal(COR.ouro, { roughness: 0.2 })); lab.add(folha);
    const telaR = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 2.6, 96, 1, true, Math.PI * 1.5 + 0.35, Math.PI * 2 - 0.7), new THREE.MeshStandardMaterial({ color: 0x0f4a33, emissive: 0x062b1d, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    lab.add(telaR);
    [["fonte de partículas alfa (caixa de chumbo)", -5, 1], ["lâmina de ouro", 0, 1.3], ["tela fluorescente (sulfeto de zinco)", 0, -1.75]].forEach(([t, x, y]) => { const r = rotulo(t, { tamanho: 0.26 }); r.position.set(x, y, 0); lab.add(r); });
    const est = { atravessaram: 0, desviaram: 0, voltaram: 0, real: false, disparando: true, zoom: false };
    const alfas = [], flashes = [];
    const novaAlfa = () => {
      const a = particula(COR.alfa, 0.07, 4, 1.4); a.position.set(-4.4, (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.12);
      a.userData = { fase: 0, dir: V(1, 0, 0) }; lab.add(a); alfas.push(a);
    };
    const sortearAngulo = () => {
      const u = Math.random();
      if (est.real) { if (u < 1 / 8000) return 90 + Math.random() * 90; if (u < 0.02) return 3 + Math.random() * 40; return Math.random() * 2; }
      if (u < 0.03) return 95 + Math.random() * 80; if (u < 0.12) return 20 + Math.random() * 70; if (u < 0.3) return 3 + Math.random() * 15; return Math.random() * 2;
    };
    // micro: núcleos de ouro numa rede, com a eletrosfera quase vazia
    const nucleos = [];
    for (let c = 0; c < 4; c++) for (let l = -3; l <= 3; l++) {
      const p = V(c * 1.6 - 1.2, l * 1.6 + (c % 2) * 0.8, 0);
      const nu = particula(COR.ouro, 0.07, 5, 1.5); nu.position.copy(p); micro.add(nu); nucleos.push(p);
      const nuvem = new THREE.Mesh(esfera(0.75, 24), new THREE.MeshBasicMaterial({ color: 0x37b7ff, transparent: true, opacity: 0.06, depthWrite: false })); nuvem.position.copy(p); micro.add(nuvem);
    }
    const rM = rotulo("zoom atômico: núcleos de ouro (+) e muito espaço vazio", { tamanho: 0.3 }); rM.position.set(0, 6.1, 0); micro.add(rM);
    micro.visible = false;
    const alfasM = [];
    const novaAlfaM = () => { const a = particula(COR.alfa, 0.09, 4, 1.4); a.position.set(-6, (Math.random() - 0.5) * 9, 0); a.userData = { v: V(4, 0, 0), vida: 0, rastro: [] };
      const linha = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffa53d, transparent: true, opacity: 0.5 })); a.userData.linha = linha; micro.add(a, linha); alfasM.push(a); };
    let acum = 0;
    const flash = p => { const f = brilho(0x9dffb5, 0.7, 1); f.position.copy(p); f.userData.vida = 0; lab.add(f); flashes.push(f); };
    const cena = {
      grupo: g, cam: [2.5, 4.5, 10], raio: 5.5, est,
      descricao: "Experimento da lâmina de ouro: partículas alfa saem de uma fonte numa caixa de chumbo, atingem uma lâmina de ouro finíssima e acendem flashes numa tela circular. A maioria atravessa reto; algumas desviam e poucas voltam.",
      rajada(n = 100){ for (let i = 0; i < n; i++) setTimeout(novaAlfa, i * 12); },
      alternarZoom(){ est.zoom = !est.zoom; lab.visible = !est.zoom; micro.visible = est.zoom; return est.zoom; },
      zerar(){ est.atravessaram = est.desviaram = est.voltaram = 0; },
      atualizar(dt){
        if (!est.zoom) {
          if (est.disparando) { acum += dt; while (acum > 0.06) { acum -= 0.06; novaAlfa(); } }
          for (let i = alfas.length - 1; i >= 0; i--) {
            const a = alfas[i], u = a.userData;
            a.position.addScaledVector(u.dir, dt * 6);
            if (u.fase === 0 && a.position.x >= 0) {
              u.fase = 1; const th = sortearAngulo() * Math.PI / 180, ph = Math.random() * Math.PI * 2;
              u.dir.set(Math.cos(th), Math.sin(th) * Math.cos(ph) * 0.35, Math.sin(th) * Math.sin(ph)).normalize();
              if (th < 3 * Math.PI / 180) est.atravessaram++; else if (th < Math.PI / 2) est.desviaram++; else est.voltaram++;
            }
            const rr = Math.hypot(a.position.x, a.position.z);
            if (u.fase === 1 && rr >= 3.25) { if (Math.abs(a.position.y) < 1.3 && !(a.position.x < -3 && Math.abs(a.position.z) < 1.2)) flash(a.position.clone()); lab.remove(a); alfas.splice(i, 1); }
            else if (rr > 6) { lab.remove(a); alfas.splice(i, 1); }
          }
          for (let i = flashes.length - 1; i >= 0; i--) { const f = flashes[i]; f.userData.vida += dt; f.material.opacity = Math.max(0, 1 - f.userData.vida / 1.2); if (f.userData.vida > 1.2) { lab.remove(f); flashes.splice(i, 1); } }
        } else {
          acum += dt; while (acum > 0.25) { acum -= 0.25; novaAlfaM(); }
          const K = 0.55;
          for (let i = alfasM.length - 1; i >= 0; i--) {
            const a = alfasM[i], u = a.userData;
            for (let s = 0; s < 8; s++) {
              const h = dt / 8, acc = V(0, 0, 0);
              nucleos.forEach(p => { const d = a.position.clone().sub(p), r2 = Math.max(0.0004, d.lengthSq()); if (r2 < 2.5) acc.addScaledVector(d.normalize(), K / r2); });
              u.v.addScaledVector(acc, h); a.position.addScaledVector(u.v, h);
            }
            u.vida += dt; u.rastro.push(a.position.clone()); if (u.rastro.length > 120) u.rastro.shift();
            u.linha.geometry.dispose(); u.linha.geometry = new THREE.BufferGeometry().setFromPoints(u.rastro);
            if (u.vida > 5 || Math.abs(a.position.x) > 8 || Math.abs(a.position.y) > 7) { micro.remove(a, u.linha); u.linha.geometry.dispose(); alfasM.splice(i, 1); }
          }
        }
      }
    };
    return cena;
  },

  /* ---------- Bohr: teste de chama e espectro ---------- */
  chama(){
    const g = new THREE.Group();
    const bico = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 2, 32), matMetal(0x8a939c)); bico.position.y = -2.6; g.add(bico);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 0.25, 40), matMetal(0x5d656e)); base.position.y = -3.6; g.add(base);
    const N = 220, pos = new Float32Array(N * 3), vida = new Float32Array(N).map(() => Math.random());
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const fogo = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.45, map: texPonto(), color: 0x3d7bff, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(fogo);
    const luzFogo = new THREE.PointLight(0x3d7bff, 3, 8); luzFogo.position.y = -1; g.add(luzFogo);
    const piv = new THREE.Group(); piv.position.y = 1.6; g.add(piv);
    let atomo = null, elem = null, acum = 0;
    const cena = {
      grupo: g, cam: [0, 1, 11], raio: 4.5, alvo: [0, 0.3, 0],
      descricao: "Bico de gás com chama azul. Acima dela, um átomo no modelo de Bohr: na chama, o elétron recebe energia, salta de nível e, ao voltar, emite luz da cor característica do elemento.",
      elemento(e){
        elem = e; piv.clear();
        if (!e) { atomo = null; fogo.material.color.setHex(0x3d7bff); luzFogo.color.setHex(0x3d7bff); return; }
        atomo = atomoBohr(e.sim, { parado: true }); atomo.grupo.scale.setScalar(Math.min(0.75, 3.2 / atomo.raio)); atomo.grupo.rotation.x = 0.45; piv.add(atomo.grupo);
        const c = new THREE.Color(e.chama); fogo.material.color.copy(c); luzFogo.color.copy(c);
      },
      atualizar(dt, t){
        for (let i = 0; i < N; i++) {
          vida[i] += dt * (0.8 + (i % 7) * 0.08); if (vida[i] > 1) vida[i] -= 1;
          const v = vida[i], a = i * 2.4 + t * 2, r = 0.35 * (1 - v) * (1 + Math.sin(t * 9 + i) * 0.15);
          pos.set([Math.cos(a) * r, -1.6 + v * 2.2, Math.sin(a) * r], i * 3);
        }
        geo.attributes.position.needsUpdate = true;
        luzFogo.intensity = 2.5 + Math.sin(t * 13) * 0.5;
        if (atomo) {
          atomo.atualizar(dt, t);
          acum += dt; if (acum > 1.1) { acum = 0; const nm = elem.linhas[Math.random() * elem.linhas.length | 0]; atomo.saltar(corOnda(nm).getHex()); }
        }
      }
    };
    return cena;
  },

  /* ---------- Chadwick: alfa → berílio → nêutron (invisível) → parafina → prótons ---------- */
  neutron(){
    const g = new THREE.Group();
    const bloco = (cor, x, w, txt, extra = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.6, 1.6), new THREE.MeshStandardMaterial({ color: cor, roughness: 0.6, ...extra })); m.position.x = x; g.add(m); const r = rotulo(txt, { tamanho: 0.26 }); r.position.set(x, 1.3, 0); g.add(r); return m; };
    bloco(0x4a4f57, -5, 1, "fonte alfa (polônio)", { metalness: 0.4 });
    bloco(0x8fa39a, -2.6, 0.5, "berílio", { metalness: 0.6, roughness: 0.3 });
    bloco(0xf4efe2, 1.2, 0.6, "parafina (rica em H)", { roughness: 0.85 });
    const det = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.6, 40), matMetal(0x6c7a88)); det.rotation.z = Math.PI / 2; det.position.x = 4.3; g.add(det);
    const rd = rotulo("detector (conta partículas com carga)", { tamanho: 0.26 }); rd.position.set(4.3, 1.3, 0); g.add(rd);
    const luzDet = brilho(0x9dffb5, 1.4, 0); luzDet.position.set(3.4, 0, 0); g.add(luzDet);
    const est = { revelar: false, contagem: 0 };
    const parts = []; let acum = 0;
    const lancar = () => {
      const a = particula(COR.alfa, 0.08, 4, 1.4); a.position.set(-4.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4); a.userData = { tipo: "a" }; g.add(a); parts.push(a);
    };
    const cena = {
      grupo: g, cam: [0, 3, 10.5], raio: 5.5, est,
      descricao: "Experimento de Chadwick: partículas alfa atingem o berílio, que solta nêutrons, partículas sem carga e invisíveis para o detector. Os nêutrons batem na parafina e arrancam prótons, que o detector consegue contar.",
      revelar(){ est.revelar = !est.revelar; return est.revelar; },
      atualizar(dt){
        acum += dt; while (acum > 0.35) { acum -= 0.35; lancar(); }
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i], u = p.userData;
          if (u.tipo === "a") { p.position.x += dt * 3; if (p.position.x > -2.85) { g.remove(p); parts.splice(i, 1);
            const n = new THREE.Group(); const m = new THREE.Mesh(esfera(0.11, 16), new THREE.MeshStandardMaterial({ color: 0xdfe6ee, transparent: true, opacity: 0.85 })); n.add(m, brilho(0xdfe6ee, 0.5, 0.6));
            n.position.copy(p.position); n.userData = { tipo: "n" }; g.add(n); parts.push(n); } }
          else if (u.tipo === "n") { p.visible = est.revelar; p.position.x += dt * 4; if (p.position.x > 0.9) { g.remove(p); parts.splice(i, 1);
            const pr = particula(COR.proton, 0.09, 4, 1.3); pr.position.copy(p.position); pr.userData = { tipo: "p" }; g.add(pr); parts.push(pr); } }
          else if (u.tipo === "p") { p.position.x += dt * 2.6; if (p.position.x > 3.5) { g.remove(p); parts.splice(i, 1); est.contagem++; luzDet.material.opacity = 1; } }
        }
        luzDet.material.opacity = Math.max(0, luzDet.material.opacity - dt * 2.5);
      }
    };
    return cena;
  },

  /* ---------- Quântico: dupla fenda com elétrons, um de cada vez ---------- */
  fenda(){
    const g = new THREE.Group();
    const canhao = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 1.4, 32), matMetal(0x7a8792)); canhao.rotation.z = Math.PI / 2; canhao.position.x = -5; g.add(canhao);
    const mParede = new THREE.MeshStandardMaterial({ color: 0x3a4652, roughness: 0.5, metalness: 0.5 });
    const d = 0.7, a = 0.18; // distância entre as fendas e largura
    const alto = 1.6 - (d / 2 + a / 2), yc = d / 2 + a / 2 + alto / 2;
    [[0, d - a], [yc, alto], [-yc, alto]].forEach(([y, h]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 2.4), mParede); m.position.set(0, y, 0); g.add(m); });
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.6), new THREE.MeshStandardMaterial({ color: 0x0b1712, roughness: 0.9 })); tela.rotation.y = -Math.PI / 2; tela.position.x = 4.6; g.add(tela);
    // o eixo vertical da tela é o y (padrão de interferência); a profundidade z é ao longo das fendas
    const MAX = 9000, pts = new Float32Array(MAX * 3); let n = 0;
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pts, 3)); geo.setDrawRange(0, 0);
    g.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.06, map: texPonto(), color: 0x7dffb0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    const olho = new THREE.Group(); const lente = new THREE.Mesh(esfera(0.25, 24), matBola(0xffffff)); const iris = new THREE.Mesh(esfera(0.13, 16), matBola(0x2f63d8)); iris.position.x = -0.17; olho.add(lente, iris); olho.position.set(0.6, 1.9, 0.9); olho.visible = false; g.add(olho);
    [["canhão de elétrons", -5, 1], ["duas fendas", 0, 2.1], ["tela detectora", 4.6, 1.75]].forEach(([t, x, y]) => { const r = rotulo(t, { tamanho: 0.27 }); r.position.set(x, y, 0); g.add(r); });
    const est = { observar: false, lancados: 0, ritmo: 30 };
    const voando = []; let acum = 0;
    const L = 4.6;
    const intens = y => { const s = Math.sin(1.9 * y) / (1.9 * y || 1e-9); const env = s * s;
      if (est.observar) { const b = (yy) => Math.exp(-((yy) ** 2) / 0.18); return 0.5 * (b(y - 0.45) + b(y + 0.45)); }
      const c = Math.cos(7.5 * y); return env * c * c; };
    const sortearY = () => { for (;;) { const y = (Math.random() * 2 - 1) * 1.25; if (Math.random() < intens(y)) return y; } };
    const cena = {
      grupo: g, cam: [-1, 2.5, 9.5], raio: 5.2, est,
      descricao: "Experimento da dupla fenda: um canhão lança elétrons, um de cada vez, contra uma parede com duas fendas. Na tela, cada elétron acende um ponto; com muitos elétrons aparecem faixas claras e escuras, como as de ondas. Quando se observa por qual fenda o elétron passa, as faixas somem e ficam só duas manchas.",
      observar(){ est.observar = !est.observar; olho.visible = est.observar; this.limpar(); return est.observar; },
      limpar(){ n = 0; est.lancados = 0; geo.setDrawRange(0, 0); },
      atualizar(dt, t){
        acum += dt * est.ritmo;
        while (acum >= 1) { acum -= 1; const e = particula(COR.eletron, 0.06, 4, 1.4); e.position.set(-4.3, 0, 0); e.userData = { y: sortearY(), z: (Math.random() - 0.5) * 2.2, fy: (Math.random() < 0.5 ? -1 : 1) * d / 2 }; g.add(e); voando.push(e); }
        for (let i = voando.length - 1; i >= 0; i--) {
          const e = voando[i], u = e.userData; e.position.x += dt * 7;
          const x = e.position.x;
          if (x < 0) { e.position.y = u.fy * (x + 4.3) / 4.3; e.position.z = u.z * 0.3 * (x + 4.3) / 4.3; }
          else { const f = x / L; e.position.y = u.fy + (u.y - u.fy) * f; e.position.z = u.z * (0.3 + 0.7 * f); }
          if (x >= L - 0.05) { g.remove(e); voando.splice(i, 1); if (n < MAX) { pts.set([L - 0.04, u.y, u.z], n * 3); n++; geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = true; } est.lancados++; }
        }
        if (olho.visible) olho.rotation.y = Math.sin(t * 2) * 0.4;
      }
    };
    return cena;
  }
};

/* elementos do teste de chama (linhas de emissão mais intensas, nm) */
export const ELEMENTOS_CHAMA = [
  { sim: "Li", nome: "Lítio", chama: "#ff2a55", cor: "vermelho-carmim", linhas: [671, 610] },
  { sim: "Na", nome: "Sódio", chama: "#ffb000", cor: "amarelo-alaranjado", linhas: [589, 589.6] },
  { sim: "K", nome: "Potássio", chama: "#c58cff", cor: "lilás", linhas: [766, 770, 404] },
  { sim: "Ca", nome: "Cálcio", chama: "#ff6a2a", cor: "vermelho-alaranjado", linhas: [622, 554, 422] },
  { sim: "Sr", nome: "Estrôncio", chama: "#ff1f3a", cor: "vermelho intenso", linhas: [641, 606, 461] },
  { sim: "Ba", nome: "Bário", chama: "#b5ff4a", cor: "verde-claro", linhas: [554, 614, 455] },
  { sim: "Cu", nome: "Cobre", chama: "#28f0a0", cor: "verde-azulado", linhas: [521, 515, 510, 578] },
  { sim: "H", nome: "Hidrogênio (lâmpada)", chama: "#ff6fb0", cor: "rosa (soma das linhas)", linhas: [656, 486, 434, 410] }
];

/* núcleos para montar (Z 1 a 8) com isótopos estáveis e radioativos conhecidos */
export const NUCLEOS = {
  1: { sim: "H", nome: "Hidrogênio", estaveis: [0, 1], radio: { 2: "trítio, radioativo" } },
  2: { sim: "He", nome: "Hélio", estaveis: [1, 2] },
  3: { sim: "Li", nome: "Lítio", estaveis: [3, 4] },
  4: { sim: "Be", nome: "Berílio", estaveis: [5], radio: { 6: "Be-10, radioativo" } },
  5: { sim: "B", nome: "Boro", estaveis: [5, 6] },
  6: { sim: "C", nome: "Carbono", estaveis: [6, 7], radio: { 8: "carbono-14, radioativo, usado na datação" } },
  7: { sim: "N", nome: "Nitrogênio", estaveis: [7, 8] },
  8: { sim: "O", nome: "Oxigênio", estaveis: [8, 9, 10] }
};

/* =========================================================
   MOLÉCULAS (bolas e varetas, coordenadas em Å)
   ========================================================= */
const CPK = { H: 0xf2f2f2, C: 0x3a3a3a, N: 0x3356e0, O: 0xe8303a, Na: 0xab5cf2, Cl: 0x31d14a };
const RAIO = { H: 0.31, C: 0.5, N: 0.48, O: 0.46, Na: 0.62, Cl: 0.6 };
export const MOLECULAS = [
  { id: "h2o", formula: "H₂O", nome: "Água", geo: "angular", ang: "104,5°", dia: "Cobre 70% do planeta e forma cerca de 60% do seu corpo. O formato angular deixa a molécula polar, por isso a água dissolve sal e açúcar.",
    at: [["O", 0, 0, 0], ["H", 0.757, 0.586, 0], ["H", -0.757, 0.586, 0]], lig: [[0, 1], [0, 2]] },
  { id: "co2", formula: "CO₂", nome: "Gás carbônico", geo: "linear", ang: "180°", dia: "Sai na sua respiração, faz as bolhas do refrigerante e é usado pelas plantas na fotossíntese. Em excesso no ar, intensifica o efeito estufa.",
    at: [["C", 0, 0, 0], ["O", 1.16, 0, 0], ["O", -1.16, 0, 0]], lig: [[0, 1, 2], [0, 2, 2]] },
  { id: "o2", formula: "O₂", nome: "Gás oxigênio", geo: "linear", ang: "—", dia: "Cerca de 21% do ar. Suas células usam o O₂ para tirar energia dos alimentos; sem ele não há combustão.",
    at: [["O", 0.6, 0, 0], ["O", -0.6, 0, 0]], lig: [[0, 1, 2]] },
  { id: "ch4", formula: "CH₄", nome: "Metano", geo: "tetraédrica", ang: "109,5°", dia: "Principal componente do gás natural e do biogás. Também é produzido no estômago dos bois e é um gás de efeito estufa.",
    at: [["C", 0, 0, 0], ["H", 0.629, 0.629, 0.629], ["H", -0.629, -0.629, 0.629], ["H", -0.629, 0.629, -0.629], ["H", 0.629, -0.629, -0.629]], lig: [[0, 1], [0, 2], [0, 3], [0, 4]] },
  { id: "nh3", formula: "NH₃", nome: "Amônia", geo: "piramidal", ang: "107°", dia: "Matéria-prima de fertilizantes que ajudam a alimentar o mundo e presente em produtos de limpeza. Tem cheiro forte e irritante.",
    at: [["N", 0, 0.12, 0], ["H", 0.94, -0.26, 0], ["H", -0.47, -0.26, 0.814], ["H", -0.47, -0.26, -0.814]], lig: [[0, 1], [0, 2], [0, 3]] },
  { id: "etanol", formula: "C₂H₅OH", nome: "Etanol (álcool)", geo: "tetraédrica nos carbonos", ang: "≈109°", dia: "O álcool combustível dos carros flex, feito da cana-de-açúcar no Brasil, e o álcool 70% que desinfeta as mãos.",
    at: [["C", -0.76, 0, 0], ["C", 0.76, 0, 0], ["O", 1.26, 1.33, 0], ["H", 2.22, 1.3, 0], ["H", -1.15, 1.02, 0], ["H", -1.15, -0.51, 0.89], ["H", -1.15, -0.51, -0.89], ["H", 1.14, -0.51, 0.89], ["H", 1.14, -0.51, -0.89]],
    lig: [[0, 1], [1, 2], [2, 3], [0, 4], [0, 5], [0, 6], [1, 7], [1, 8]] },
  { id: "nacl", formula: "NaCl", nome: "Sal de cozinha (cristal)", geo: "retículo cúbico", ang: "90°", dia: "Não forma moléculas: é um cristal de íons Na⁺ e Cl⁻ que se alternam em todas as direções. Por isso os grãos de sal são cubinhos.",
    cristal: true }
];
export function construirMolecula(m, { estilo = "bolas", rotulos = true } = {}){
  const g = new THREE.Group();
  if (m.cristal) {
    const n = 2, a = 1.4;
    for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) {
      const s = (x + y + z) % 2 === 0 ? "Na" : "Cl", r = estilo === "espaco" ? (s === "Na" ? 0.55 : 0.95) : (s === "Na" ? 0.3 : 0.48);
      const b = new THREE.Mesh(esfera(r, 24), matBola(CPK[s])); b.position.set(x * a, y * a, z * a); g.add(b);
      if (estilo !== "espaco") {
        if (x < n) g.add(vareta(V(x * a, y * a, z * a), V((x + 1) * a, y * a, z * a))); if (y < n) g.add(vareta(V(x * a, y * a, z * a), V(x * a, (y + 1) * a, z * a))); if (z < n) g.add(vareta(V(x * a, y * a, z * a), V(x * a, y * a, (z + 1) * a)));
      }
    }
    if (rotulos) { const r1 = rotulo("Na⁺ (roxo)", { tamanho: 0.32 }), r2 = rotulo("Cl⁻ (verde)", { tamanho: 0.32 }); r1.position.set(-1.5, 3.9, 0); r2.position.set(1.5, 3.9, 0); g.add(r1, r2); }
    return { grupo: g, cam: [5, 4, 8], raio: 4, descricao: m.nome + ": cristal cúbico de íons sódio e cloreto alternados.", atualizar(dt){ g.rotation.y += dt * 0.2; } };
  }
  const esc = 1.5;
  const pos = m.at.map(a => V(a[1], a[2], a[3]).multiplyScalar(esc));
  m.at.forEach((a, i) => {
    const r = estilo === "espaco" ? RAIO[a[0]] * 2.6 : RAIO[a[0]] * 0.95;
    const b = new THREE.Mesh(esfera(r, 40), matBola(CPK[a[0]])); b.position.copy(pos[i]); g.add(b);
    if (rotulos) { const s = rotulo(a[0], { tamanho: 0.28 }); s.position.copy(pos[i]).add(V(0, r + 0.25, 0)); g.add(s); }
  });
  if (estilo !== "espaco") m.lig.forEach(([i, j, ordem = 1]) => {
    if (ordem === 1) { g.add(vareta(pos[i], pos[j])); return; }
    const d = pos[j].clone().sub(pos[i]), p = new THREE.Vector3(0, 0, 1).cross(d).normalize().multiplyScalar(0.13);
    if (p.lengthSq() < 1e-6) p.set(0, 0.13, 0);
    g.add(vareta(pos[i].clone().add(p), pos[j].clone().add(p), 0.07), vareta(pos[i].clone().sub(p), pos[j].clone().sub(p), 0.07));
  });
  const c = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()); g.children.forEach(o => o.position.sub(c));
  return { grupo: g, cam: [0, 1.5, 7.5], raio: 3, descricao: `${m.nome} (${m.formula}): geometria ${m.geo}, ângulo de ligação ${m.ang}.`, atualizar(dt){ g.rotation.y += dt * 0.3; } };
}
function vareta(a, b, r = 0.1){
  const d = b.clone().sub(a), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 16), new THREE.MeshPhysicalMaterial({ color: 0xc9d4dc, roughness: 0.3, metalness: 0.2, clearcoat: 0.6 }));
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}
export { CAMADAS, Z_DE };
