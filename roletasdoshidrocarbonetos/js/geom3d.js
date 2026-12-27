/* =========================================================
   Roletas dos Hidrocarbonetos · geometria 3D de qualquer cadeia sorteada
   Recebe a molécula de quimica.montar (carbonos e ligações; os H ficam implícitos), põe os
   hidrogênios e calcula as posições com a geometria do carbono:
     sp³ (só simples)  → tetraédrico, 109,5°      · C–C 1,54 Å · C–H 1,09 Å
     sp² (uma dupla)   → trigonal plano, 120°     · C=C 1,34 Å
     sp  (uma tripla)  → linear, 180°             · C≡C 1,20 Å
   As cadeias são árvores (sem anéis): cada átomo é posto a partir do vizinho já colocado, com a
   conformação anti (zigue-zague), como nos livros. Não usa bibliotecas: roda no navegador e no Node.
   ========================================================= */
import { hidrogenios } from "./quimica.js?v=20261227b";

export const COMPRIMENTO = { CC1: 1.54, CC2: 1.34, CC3: 1.2, CH: 1.09 };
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
  const comp = (i, v) => atomos[v.j].el === "H" || atomos[i].el === "H" ? COMPRIMENTO.CH : v.o === 3 ? COMPRIMENTO.CC3 : v.o === 2 ? COMPRIMENTO.CC2 : COMPRIMENTO.CC1;

  const pai = new Array(atomos.length).fill(-1), feito = new Array(atomos.length).fill(false);
  // raiz: um carbono da ponta da cadeia montada (ou o metano)
  const raiz = 0; atomos[raiz].p = [0, 0, 0]; feito[raiz] = true;
  const ref = new Array(atomos.length).fill(null);   // direção de referência para fixar o diedro (anti)
  const fila = [raiz];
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
  relaxar(atomos, ligacoes);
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
