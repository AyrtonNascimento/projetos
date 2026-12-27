/* =========================================================
   Roletas dos Hidrocarbonetos · geometria 3D de qualquer cadeia sorteada
   Recebe a molécula de quimica.montar (carbonos e ligações; os H ficam implícitos), põe os
   hidrogênios e calcula as posições com a geometria do carbono:
     sp³ (só simples)  → tetraédrico, 109,5°      · C–C 1,54 Å · C–H 1,09 Å
     sp² (uma dupla)   → trigonal plano, 120°     · C=C 1,34 Å
     sp  (uma tripla)  → linear, 180°             · C≡C 1,20 Å
   Cadeias abertas: cada átomo é posto a partir do vizinho já colocado, com a conformação anti
   (zigue-zague), como nos livros. Com anel (ciclo-hexano, benzeno…), essa forma inicial é ajustada
   passo a passo até cada ligação ter o comprimento certo e cada ângulo o da hibridização: o
   ciclo-hexano sai em cadeira e o benzeno, plano. Não usa bibliotecas: roda no navegador e no Node.
   ========================================================= */
import { hidrogenios } from "./quimica.js?v=20261227g";

export const COMPRIMENTO = { CC1: 1.54, CC2: 1.34, CC3: 1.2, CH: 1.09, AROM: 1.40 };
export const ANGULO = { sp3: 109.47, sp2: 120, sp: 180 };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const soma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mult = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norma = a => { const l = Math.hypot(...a) || 1; return mult(a, 1 / l); };
/* um vetor perpendicular a u, o mais perto possível de r (ou qualquer um, se r for paralelo) */
function perpendicular(u, r) {
  let w = sub(r, mult(u, ponto(r, u)));
  if (Math.hypot(...w) < 1e-6) w = cruz(u, Math.abs(u[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]);
  return norma(w);
}

/* m = { atomos:[{el}], ligacoes:[{a,b,ordem}] } → { atomos:[{el, p:[x,y,z], hib, c?}], ligacoes:[{a,b,ordem}] }
   Os índices dos carbonos são os mesmos de m; os H vêm depois. */
export function geometria(m) {
  const nC = m.atomos.length, hs = hidrogenios(m).slice(0, nC);
  const atomos = m.atomos.map((a, i) => ({ el: "C", c: i })), ligacoes = m.ligacoes.map(l => ({ ...l }));
  hs.forEach((h, i) => { for (let k = 0; k < h; k++) { atomos.push({ el: "H", de: i }); ligacoes.push({ a: i, b: atomos.length - 1, ordem: 1 }); } });
  const viz = atomos.map(() => []);
  ligacoes.forEach(l => { viz[l.a].push({ j: l.b, o: l.ordem }); viz[l.b].push({ j: l.a, o: l.ordem }); });
  // carbonos antes dos hidrogênios: o primeiro filho fica anti ao avô e a cadeia sai em zigue-zague
  viz.forEach(v => v.sort((x, y) => (atomos[x.j].el === "H") - (atomos[y.j].el === "H") || x.j - y.j));
  atomos.forEach((a, i) => { const maior = Math.max(1, ...viz[i].map(v => v.o)); a.hib = maior === 3 ? "sp" : maior === 2 ? "sp2" : "sp3"; });
  const comp0 = l => atomos[l.a].el === "H" || atomos[l.b].el === "H" ? COMPRIMENTO.CH : l.ordem === 3 ? COMPRIMENTO.CC3 : l.ordem === 2 ? COMPRIMENTO.CC2 : COMPRIMENTO.CC1;
  const comp = (i, v) => atomos[v.j].el === "H" || atomos[i].el === "H" ? COMPRIMENTO.CH : v.o === 3 ? COMPRIMENTO.CC3 : v.o === 2 ? COMPRIMENTO.CC2 : COMPRIMENTO.CC1;

  const pai = new Array(atomos.length).fill(-1), feito = new Array(atomos.length).fill(false);
  // raiz: um carbono da ponta da cadeia montada (ou o metano)
  const raiz = 0; atomos[raiz].p = [0, 0, 0]; feito[raiz] = true;
  const ref = new Array(atomos.length).fill(null);   // direção de referência para fixar o diedro (anti)
  const fila = [raiz];
  const temAnel = m.ligacoes.length >= nC;
  // com anel, a árvore de partida ignora as ligações que fecham o anel (ficam para o ajuste)
  if (temAnel) { const visto = new Set([0]), arv = new Set(), f = [0]; while (f.length) { const i = f.shift(); viz[i].forEach(v => { if (!visto.has(v.j)) { visto.add(v.j); arv.add(i < v.j ? i + "-" + v.j : v.j + "-" + i); f.push(v.j); } }); }
    viz.forEach((v, i) => { const filtrado = v.filter(x => arv.has(i < x.j ? i + "-" + x.j : x.j + "-" + i)); v.fechos = v.filter(x => !filtrado.includes(x)); v.length = 0; v.push(...filtrado); }); }
  while (fila.length) {
    const i = fila.shift(), pi = atomos[i].p, filhos = viz[i].filter(v => !feito[v.j]);
    if (!filhos.length) continue;
    const ang = ANGULO[atomos[i].hib] * Math.PI / 180;
    const passos = atomos[i].hib === "sp3" ? [0, 120, 240] : atomos[i].hib === "sp2" ? [0, 180] : [0];
    // u aponta para o vizinho já posto (o pai); na raiz, o primeiro filho vai para +x e faz esse papel
    const u = pai[i] < 0 ? [1, 0, 0] : norma(sub(atomos[pai[i]].p, pi));
    const w = mult(perpendicular(u, ref[i] || [0, 1, 0]), -1), u2 = cruz(u, w);   // −w: o lado oposto ao avô (anti)
    const dir = f => { const fr = f * Math.PI / 180; return norma(soma(mult(u, Math.cos(ang)), mult(soma(mult(w, Math.cos(fr)), mult(u2, Math.sin(fr))), Math.sin(ang)))); };
    const dirs = pai[i] < 0 ? [u, ...passos.slice(0, filhos.length - 1).map(dir)] : passos.slice(0, filhos.length).map(dir);
    filhos.forEach((v, k) => { atomos[v.j].p = soma(pi, mult(dirs[k], comp(i, v))); pai[v.j] = i; feito[v.j] = true; fila.push(v.j); });
    // referência do diedro de cada filho: a direção de i para o próprio pai (ou, na raiz, para um irmão)
    filhos.forEach((v, k) => {
      const outro = pai[i] >= 0 ? pai[i] : (filhos[k === 0 ? 1 : 0] || {}).j;
      ref[v.j] = outro != null ? sub(atomos[outro].p, pi) : [0, 1, 0];
    });
  }
  if (temAnel) ajustarAnel(atomos, ligacoes, comp0); else relaxar(atomos, ligacoes);
  // centraliza
  const c = mult(atomos.reduce((s, a) => soma(s, a.p), [0, 0, 0]), 1 / atomos.length);
  atomos.forEach(a => { a.p = sub(a.p, c); });
  return { atomos, ligacoes };
}

/* Afasta átomos que se chocam girando partes da molécula em torno das ligações simples C–C
   (como as conformações reais): comprimentos e ângulos não mudam, só os diedros. */
function relaxar(atomos, ligacoes) {
  const N = atomos.length, viz = atomos.map(() => []);
  ligacoes.forEach(l => { viz[l.a].push(l.b); viz[l.b].push(l.a); });
  const perto = atomos.map((_, i) => { const s = new Set([i, ...viz[i]]); viz[i].forEach(k => viz[k].forEach(j => s.add(j))); return s; });
  const minimo = (x, y) => x.el === "H" && y.el === "H" ? 2.2 : x.el === "H" || y.el === "H" ? 2.5 : 2.9;
  const custo = () => { let c = 0; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { if (perto[i].has(j)) continue; const d = Math.hypot(...sub(atomos[i].p, atomos[j].p)), m = minimo(atomos[i], atomos[j]); if (d < m) c += (m - d) ** 2; } return c; };
  const lado = (a, b) => { const s = new Set([b]), pilha = [b]; while (pilha.length) { const x = pilha.pop(); for (const y of viz[x]) if (y !== a && !s.has(y)) { s.add(y); pilha.push(y); } } return [...s]; };
  const girar = (idx, o, eixo, ang) => { const c = Math.cos(ang), s = Math.sin(ang); idx.forEach(i => { const v = sub(atomos[i].p, o); atomos[i].p = soma(o, soma(soma(mult(v, c), mult(cruz(eixo, v), s)), mult(eixo, ponto(eixo, v) * (1 - c)))); }); };
  const giraveis = ligacoes.filter(l => l.ordem === 1 && atomos[l.a].el === "C" && atomos[l.b].el === "C" && viz[l.a].length > 1 && viz[l.b].length > 1);
  let atual = custo();
  for (let volta = 0; volta < 4 && atual > 1e-6; volta++) {
    for (const l of giraveis) {
      const ladoB = lado(l.a, l.b), menor = ladoB.length * 2 <= N ? { idx: ladoB, o: l.a, d: l.b } : { idx: lado(l.b, l.a), o: l.b, d: l.a };
      const o = atomos[menor.o].p, eixo = norma(sub(atomos[menor.d].p, o));
      let melhor = { ang: 0, c: atual };
      for (const ang of [60, 120, 180, 240, 300, 30, 90, 150, 210, 270, 330]) {
        const r = ang * Math.PI / 180; girar(menor.idx, o, eixo, r); const c = custo(); girar(menor.idx, o, eixo, -r);
        if (c < melhor.c - 1e-9) melhor = { ang: r, c };
      }
      if (melhor.ang) { girar(menor.idx, o, eixo, melhor.ang); atual = melhor.c; }
    }
  }
}

/* Ajuste com anel: alvos de distância para cada ligação (1-2) e para cada par de vizinhos de um
   mesmo átomo (1-3, pela lei dos cossenos com o ângulo da hibridização), mais afastamento dos
   demais pares. Começa da árvore com um pequeno desvio fixo (sempre a mesma forma). */
function ajustarAnel(atomos, ligacoes, comp0) {
  const N = atomos.length, viz = atomos.map(() => []), alvos = [], dl = new Map(), arom = aromaticas(atomos, ligacoes);
  ligacoes.forEach(l => { const d = arom.has(l) ? COMPRIMENTO.AROM : comp0(l); viz[l.a].push(l.b); viz[l.b].push(l.a); dl.set(l.a + "-" + l.b, d); dl.set(l.b + "-" + l.a, d); alvos.push([l.a, l.b, d, 1]); });
  atomos.forEach((a, j) => { const th = ANGULO[a.hib] * Math.PI / 180;
    for (let x = 0; x < viz[j].length; x++) for (let y = x + 1; y < viz[j].length; y++) { const i = viz[j][x], k = viz[j][y], p = dl.get(i + "-" + j), q = dl.get(k + "-" + j);
      if (dl.has(i + "-" + k)) continue;   // anel de 3: os dois vizinhos já estão ligados entre si
      alvos.push([i, k, Math.sqrt(p * p + q * q - 2 * p * q * Math.cos(th)), 0.6]); } });
  const ligado = new Set(alvos.map(([i, k]) => i < k ? i + "-" + k : k + "-" + i));
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5;
  atomos.forEach(a => { a.p = a.p.map(v => v + rnd() * 0.6); });
  const mover = (i, k, alvo, w) => { const v = sub(atomos[k].p, atomos[i].p), d = Math.hypot(...v) || 1e-6, c = mult(v, (d - alvo) / d * 0.5 * w); atomos[i].p = soma(atomos[i].p, c); atomos[k].p = sub(atomos[k].p, c); };
  // dois carbonos sp² ligados (C=C, e no benzeno também as simples entre duplas): eles e os vizinhos ficam num plano
  const planos = ligacoes.filter(l => atomos[l.a].hib === "sp2" && atomos[l.b].hib === "sp2").map(l => {
    const ref = viz[l.a].find(x => x !== l.b), resto = [...viz[l.a].filter(x => x !== l.b && x !== ref), ...viz[l.b].filter(x => x !== l.a)];
    return ref == null ? null : [l.a, l.b, ref, resto]; }).filter(Boolean);
  const aplanar = ([j, k, r, resto]) => { const n = norma(cruz(sub(atomos[k].p, atomos[j].p), sub(atomos[r].p, atomos[j].p)));
    resto.forEach(x => { const d = ponto(sub(atomos[x].p, atomos[j].p), n); atomos[x].p = sub(atomos[x].p, mult(n, d * 0.15)); }); };
  for (let it = 0; it < 4000; it++) {
    for (const [i, k, d, w] of alvos) mover(i, k, d, w);
    if (it > 1500) planos.forEach(aplanar);   // 2ª fase: depois que comprimentos e ângulos acertaram
    if (it % 4 === 0) for (let i = 0; i < N; i++) for (let k = i + 1; k < N; k++) {
      if (ligado.has(i + "-" + k)) continue;
      const m = atomos[i].el === "H" && atomos[k].el === "H" ? 2.1 : atomos[i].el === "H" || atomos[k].el === "H" ? 2.4 : 2.45;
      const d = Math.hypot(...sub(atomos[k].p, atomos[i].p)); if (d < m) mover(i, k, m, 0.3);
    }
  }
}

/* ligações de um anel de seis carbonos com simples e duplas alternadas (anel benzênico) */
export function aromaticas(atomos, ligacoes) {
  const viz = atomos.map(() => []); ligacoes.forEach(l => { if (atomos[l.a].el === "C" && atomos[l.b].el === "C") { viz[l.a].push(l); viz[l.b].push(l); } });
  const out = new Set();
  const busca = (ini, at, cam, usadas) => {
    if (cam.length === 6) { const f = viz[at].find(l => (l.a === ini || l.b === ini) && !usadas.includes(l)); if (f) { const ls = [...usadas, f]; if (ls.every((l, i) => l.ordem !== ls[(i + 1) % 6].ordem && l.ordem <= 2)) ls.forEach(l => out.add(l)); } return; }
    for (const l of viz[at]) { const o = l.a === at ? l.b : l.a; if (cam.includes(o) || usadas.includes(l)) continue; busca(ini, o, [...cam, o], [...usadas, l]); }
  };
  atomos.forEach((a, i) => { if (a.el === "C") busca(i, i, [i], []); });
  return out;
}

/* conferências para os testes e para a descrição falada */
export const distancia = (a, b) => Math.hypot(...sub(a.p, b.p));
export function anguloEm(g, i, j, k) {
  const u = norma(sub(g.atomos[i].p, g.atomos[j].p)), v = norma(sub(g.atomos[k].p, g.atomos[j].p));
  return Math.acos(Math.max(-1, Math.min(1, ponto(u, v)))) * 180 / Math.PI;
}
export const raio = g => Math.max(1, ...g.atomos.map(a => Math.hypot(...a.p)));
/* a menor distância entre dois átomos que não estão ligados nem têm vizinho em comum (choque) */
export function menorContato(g) {
  const viz = g.atomos.map(() => new Set());
  g.ligacoes.forEach(l => { viz[l.a].add(l.b); viz[l.b].add(l.a); });
  let min = Infinity;
  for (let i = 0; i < g.atomos.length; i++) for (let j = i + 1; j < g.atomos.length; j++) {
    if (viz[i].has(j) || [...viz[i]].some(k => viz[k].has(j))) continue;
    min = Math.min(min, distancia(g.atomos[i], g.atomos[j]));
  }
  return min;
}
