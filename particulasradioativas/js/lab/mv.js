/* RadioLab 3D · a matemática da meia-vida (V7.0, seção 23). Sem DOM: roda no navegador e nos testes de Node.
   N(t) = N₀ · (1/2)^(t/T½) = N₀ · e^(−λt), λ = ln 2 / T½, atividade = λN.
   A simulação é probabilística: em cada passo de tempo Δt, cada núcleo que resta decai com chance 1 − (1/2)^(Δt/T½),
   sem combinar com os outros. Todo resultado da simulação é dado SIMULADO, não medido. */

export const LN2 = Math.LN2;
/* as unidades da base (o ano é o do IAEA: 365,2422 dias) */
export const UNIDADES = [
  { id: "ns", nome: "nanossegundos", um: "nanossegundo", s: 1e-9 },
  { id: "µs", nome: "microssegundos", um: "microssegundo", s: 1e-6 },
  { id: "ms", nome: "milissegundos", um: "milissegundo", s: 1e-3 },
  { id: "s", nome: "segundos", um: "segundo", s: 1 },
  { id: "min", nome: "minutos", um: "minuto", s: 60 },
  { id: "h", nome: "horas", um: "hora", s: 3600 },
  { id: "d", nome: "dias", um: "dia", s: 86400 },
  { id: "a", nome: "anos", um: "ano", s: 31556925.974592 }
];
export const unidade = id => UNIDADES.find(u => u.id === id) || UNIDADES[3];
export const paraSegundos = (v, u) => v * unidade(u).s;
export const deSegundos = (s, u) => s / unidade(u).s;

/* a unidade em que a meia-vida fica entre 1 e 1000 (ou a maior que couber) */
export function melhorUnidade(seg){
  let m = UNIDADES[0];
  for (const u of UNIDADES) if (seg / u.s >= 1) m = u;
  return m;
}

export const lambda = T => LN2 / T;
export const teorico = (N0, t, T) => N0 * Math.pow(0.5, t / T);
export const teoricoExp = (N0, t, T) => N0 * Math.exp(-lambda(T) * t);
export const fracao = (t, T) => Math.pow(0.5, t / T);
export const tempoParaFracao = (f, T) => T * Math.log2(1 / f);
export const vidaMedia = T => T / LN2;
/* atividade em becquerel (decaimentos por segundo): T em segundos */
export const atividade = (Tseg, N) => lambda(Tseg) * N;

/* sorteio com semente (a mesma semente dá a mesma simulação, para repetir e conferir) */
export function sorteio(seed){ let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* a curva teórica em `passos` intervalos iguais de 0 a tMax */
export function curva(N0, T, tMax, passos = 40){
  const r = []; for (let i = 0; i <= passos; i++) { const t = tMax * i / passos; r.push({ t, N: teorico(N0, t, T) }); } return r;
}

/* uma população de N0 núcleos, passo a passo */
export function simular({ N0, T, tMax, passos = 40, seed = 1 }){
  const r = sorteio(seed), dt = tMax / passos, q = 1 - Math.pow(0.5, dt / T), pts = [{ t: 0, N: N0 }];
  let N = N0;
  for (let i = 1; i <= passos; i++) {
    let dec = 0; for (let k = 0; k < N; k++) if (r() < q) dec++;
    N -= dec; pts.push({ t: dt * i, N });
  }
  return pts;
}

/* várias repetições com sementes diferentes: cada uma, a média, o menor e o maior valor em cada instante */
export function repetir({ N0, T, tMax, passos = 40, rep = 5, seed = 1 }){
  const runs = []; for (let k = 0; k < rep; k++) runs.push(simular({ N0, T, tMax, passos, seed: seed * 7919 + k * 104729 }));
  const media = runs[0].map((p, i) => ({ t: p.t, N: runs.reduce((s, r) => s + r[i].N, 0) / rep }));
  const fim = runs.map(r => r[r.length - 1].N), m = fim.reduce((s, x) => s + x, 0) / rep;
  const desvio = Math.sqrt(fim.reduce((s, x) => s + (x - m) ** 2, 0) / (rep > 1 ? rep - 1 : 1));
  return { runs, media, fim, mediaFim: m, minFim: Math.min(...fim), maxFim: Math.max(...fim), desvio, teoFim: teorico(N0, tMax, T) };
}

/* estimar a meia-vida de uma série de pontos: o primeiro instante em que N ≤ N0/2 (interpolado) */
export function meiaVidaDosDados(pts){
  const alvo = pts[0].N / 2;
  for (let i = 1; i < pts.length; i++) if (pts[i].N <= alvo) {
    const a = pts[i - 1], b = pts[i]; if (a.N === b.N) return b.t;
    return a.t + (a.N - alvo) * (b.t - a.t) / (a.N - b.N);
  }
  return null;
}

/* o tempo de vida de um núcleo sozinho: imprevisível, com média T/ln 2 */
export const tempoDeVida = (r, T) => -Math.log(1 - r()) / lambda(T);

/* dados de "lançar dados": começa com n dados; a cada lançamento, sai quem tirar 6 (chance 1/6) */
export function lancarDados(n, lances, seed = 1){
  const r = sorteio(seed), pts = [{ t: 0, N: n }]; let N = n;
  for (let i = 1; i <= lances; i++) { let s = 0; for (let k = 0; k < N; k++) if (r() < 1 / 6) s++; N -= s; pts.push({ t: i, N }); }
  return pts;
}
/* a "meia-vida" dos dados: (5/6)^n = 1/2 → n = ln 2 / ln(6/5) ≈ 3,8 lançamentos */
export const MEIA_VIDA_DADO = LN2 / Math.log(6 / 5);

/* contagens de um detector (modelo de Poisson): média μ por intervalo */
export function poisson(r, mu){
  if (mu > 60) { /* aproximação normal para médias grandes */ const u = 1 - r(), v = r(); return Math.max(0, Math.round(mu + Math.sqrt(mu) * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v))); }
  const L = Math.exp(-mu); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1;
}

/* números em português: 1234,5 → "1.234,5"; muito grandes ou pequenos em notação científica */
export function num(x, casas = 2){
  if (x === null || x === undefined || !Number.isFinite(x)) return "—";
  const a = Math.abs(x);
  if (a !== 0 && (a >= 1e7 || a < 1e-3)) {
    const e = Math.floor(Math.log10(a)), m = x / 10 ** e;
    return `${m.toLocaleString("pt-BR", { maximumFractionDigits: casas })} × 10${String(e).split("").map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹"["0123456789".indexOf(c)] || (c === "-" ? "⁻" : c)).join("")}`;
  }
  return x.toLocaleString("pt-BR", { maximumFractionDigits: casas });
}
export const pct = (x, casas = 1) => `${num(100 * x, casas)} %`;
/* um tempo com a unidade escrita por extenso */
export function tempo(seg, u){
  const un = u ? unidade(u) : melhorUnidade(seg), v = seg / un.s;
  return `${num(v, v < 10 ? 2 : 1)} ${Math.abs(v - 1) < 1e-9 ? un.um : un.nome}`;
}
