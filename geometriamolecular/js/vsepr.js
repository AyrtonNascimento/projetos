/* =========================================================
   GeoMol Quest · motor VSEPR (TRPECV)
   Sem DOM: usado no navegador e no script que gera/valida os dados (scripts/).
   Referência: Atkins & Jones, Princípios de Química, cap. 3, seções 3.1–3.3
   (Figuras 3.1, 3.2 e 3.7; Caixa de Ferramentas 3.1).
   Convenções: vetores [x, y, z], eixo y para cima (como no Three.js).
   ========================================================= */

export const GEO_ELETRONICA = {
  2: { id: "linear", nome: "Linear" },
  3: { id: "trigonal_plana", nome: "Trigonal plana" },
  4: { id: "tetraedrica", nome: "Tetraédrica" },
  5: { id: "bipiramidal_trigonal", nome: "Bipiramidal trigonal" },
  6: { id: "octaedrica", nome: "Octaédrica" },
  7: { id: "bipiramidal_pentagonal", nome: "Bipiramidal pentagonal" }
};

/* Forma molecular por fórmula AXnEm (somente a posição dos átomos dá o nome; Fig. 3.1).
   conhecido:false → o modelo prevê a forma, mas não há exemplo conhecido (Fig. 3.7, AX2E4). */
export const FORMAS = {
  "2,0": { id: "linear", nome: "Linear", angulos: ["180°"] },
  "3,0": { id: "trigonal_plana", nome: "Trigonal plana", angulos: ["120°"] },
  "2,1": { id: "angular", nome: "Angular", angulos: ["< 120°"] },
  "4,0": { id: "tetraedrica", nome: "Tetraédrica", angulos: ["109,5°"] },
  "3,1": { id: "piramidal_trigonal", nome: "Piramidal trigonal", angulos: ["< 109,5°"] },
  "2,2": { id: "angular", nome: "Angular", angulos: ["< 109,5°"] },
  "5,0": { id: "bipiramidal_trigonal", nome: "Bipiramidal trigonal", angulos: ["90°", "120°", "180°"] },
  "4,1": { id: "gangorra", nome: "Gangorra", angulos: ["< 90°", "< 120°", "< 180°"] },
  "3,2": { id: "em_t", nome: "Em T", angulos: ["< 90°", "< 180°"] },
  "2,3": { id: "linear", nome: "Linear", angulos: ["180°"] },
  "6,0": { id: "octaedrica", nome: "Octaédrica", angulos: ["90°", "180°"] },
  "5,1": { id: "piramidal_quadrada", nome: "Piramidal quadrada", angulos: ["< 90°"] },
  "4,2": { id: "quadrado_planar", nome: "Quadrado planar", angulos: ["90°", "180°"] },
  "3,3": { id: "em_t", nome: "Em T", angulos: ["< 90°"], conhecido: false },
  "2,4": { id: "linear", nome: "Linear", angulos: ["180°"], conhecido: false },
  "7,0": { id: "bipiramidal_pentagonal", nome: "Bipiramidal pentagonal", angulos: ["72°", "90°", "180°"] },
  "6,1": { id: "piramidal_pentagonal", nome: "Piramidal pentagonal (octaédrica distorcida)", angulos: ["≈ 72°", "≈ 90°"], limite: true },
  "5,2": { id: "pentagonal_plana", nome: "Pentagonal plana", angulos: ["72°"] }
};

/* Nomes alternativos usados no material de referência (para o aluno reconhecer os dois). */
export const SINONIMOS = {
  piramidal_trigonal: ["pirâmide trigonal"], bipiramidal_trigonal: ["bipirâmide trigonal"],
  gangorra: ["balanço", "tetraedro distorcido"], piramidal_quadrada: ["pirâmide quadrada"],
  bipiramidal_pentagonal: ["bipirâmide pentagonal"], trigonal_plana: ["trigonal planar"],
  angular: ["dobrada", "em V"], quadrado_planar: ["quadrática plana"]
};

export const DEG = Math.PI / 180;
export const TETRA = Math.acos(-1 / 3) / DEG; // 109,47°

/* ---------- vetores ---------- */
export const v = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  angulo: (a, b) => {
    const c = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / ((Math.hypot(...a) * Math.hypot(...b)) || 1);
    return Math.acos(Math.max(-1, Math.min(1, c))) / DEG;
  },
  r: (a, n = 4) => a.map(x => Math.round(x * 10 ** n) / 10 ** n)
};
/* algum vetor perpendicular a a */
export function perpendicular(a){
  const t = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  return v.norm(v.cross(a, t));
}

/* ---------- posições ideais dos domínios (Fig. 3.2) ----------
   Ordem pensada para a regra de colocação dos pares isolados (abaixo). */
export function posicoesIdeais(D){
  const s = Math.sin, c = Math.cos;
  switch (D) {
    case 1: return [[1, 0, 0]];
    case 2: return [[-1, 0, 0], [1, 0, 0]];
    case 3: return [0, 1, 2].map(k => [c((90 + 120 * k) * DEG), s((90 + 120 * k) * DEG), 0]);
    case 4: {
      const y = -1 / 3, r = Math.sqrt(8) / 3;
      return [[0, 1, 0], ...[0, 1, 2].map(k => [r * c((90 + 120 * k) * DEG), y, r * s((90 + 120 * k) * DEG)])];
    }
    case 5: // 3 equatoriais (plano xz) e depois 2 axiais (eixo y)
      return [...[0, 1, 2].map(k => [c(120 * k * DEG), 0, s(120 * k * DEG)]), [0, 1, 0], [0, -1, 0]];
    case 6: // ordem: um eixo, o oposto, depois o quadrado
      return [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
    case 7: // 2 axiais e depois 5 equatoriais
      return [[0, 1, 0], [0, -1, 0], ...[0, 1, 2, 3, 4].map(k => [c(72 * k * DEG), 0, s(72 * k * DEG)])];
  }
  throw new Error("Número de domínios fora de 1–7: " + D);
}

/* Onde ficam os pares isolados (índices em posicoesIdeais):
   5 domínios → equatoriais primeiro (Fig. 3.4: um par equatorial repele só 2 pares a 90°);
   6 domínios → em posições opostas (Fig. 3.6); 7 → axiais. */
export function indicesPares(D, E){
  if (E <= 0) return [];
  const ordem = {
    2: [0, 1], 3: [0, 1, 2], 4: [0, 1, 2, 3],
    5: [0, 1, 2, 3, 4],
    6: [0, 1, 2, 3, 4, 5],  // 1 par: topo; 2: topo e base (trans); 3 e 4: seguem pelo quadrado
    7: [0, 1, 2, 3, 4, 5, 6]
  }[D];
  if (D === 6 && E === 3) return [0, 2, 3];  // AX3E3: em T (o 3º par fica oposto a outro par)
  if (D === 6 && E === 4) return [2, 3, 4, 5];  // AX2E4: os 2 átomos no eixo (linear)
  return ordem.slice(0, E);
}

export function forma(n, E){
  return FORMAS[`${n},${E}`] || null;
}
export function geoEletronica(D){ return GEO_ELETRONICA[D] || null; }
export function notacaoAXE(n, E, html = false){
  const sub = k => (html ? `<sub>${k}</sub>` : String(k).split("").map(d => "₀₁₂₃₄₅₆₇₈₉"[+d]).join(""));
  return "AX" + (n > 1 ? sub(n) : "") + (E > 0 ? "E" + (E > 1 ? sub(E) : "") : "");
}

/* Classificação completa de um átomo central. n = átomos ligados, E = pares isolados
   (um elétron desemparelhado conta como uma região, como em NO2 — seção 3.2). */
export function classificar(n, E){
  const D = n + E;
  if (n < 1) return { ok: false, motivo: "Sem átomos ligados não há forma molecular." };
  if (D < 2 && n === 1) return { ok: true, D: 1 + E, n, E, axe: notacaoAXE(n, E), eletronica: null,
    molecular: { id: "linear", nome: "Linear (diatômica)" }, diatomica: true };
  if (D > 7) return { ok: false, motivo: "Mais de 7 regiões de elétrons em volta do átomo central: fora do alcance do modelo VSEPR." };
  const f = forma(n, E);
  if (!f) return { ok: false, motivo: "Combinação não prevista pelo modelo." };
  return { ok: true, D, n, E, axe: notacaoAXE(n, E), eletronica: geoEletronica(D), molecular: f };
}

/* Direções ideais: { ligantes:[dir], pares:[dir] } */
export function direcoesIdeais(n, E){
  const D = n + E, pos = posicoesIdeais(D), ip = indicesPares(D, E);
  const pares = ip.map(i => pos[i]);
  const ligantes = pos.filter((_, i) => !ip.includes(i));
  return { ligantes, pares };
}

/* Direções com os ângulos experimentais (distorções causadas pelos pares isolados).
   Cada caso é construído analiticamente; o resto usa a geometria ideal.
   exp: { angulo } (AX2E, AX2E2, AX3E, AX3 com 2 ligantes iguais)
        { axax, eqeq } (AX4E)  { axeq } (AX3E2)  { axbase } (AX5E) */
export function direcoesComAngulos(n, E, exp){
  const s = Math.sin, c = Math.cos;
  if (!exp) return direcoesIdeais(n, E);
  if (n === 2 && (E === 1 || E === 2) && exp.angulo){
    const t = exp.angulo / 2 * DEG;
    const ligantes = [[-s(t), -c(t), 0], [s(t), -c(t), 0]];
    if (E === 1) return { ligantes, pares: [[0, 1, 0]] };
    // pares no plano perpendicular (posição ilustrativa: o VSEPR não dá o ângulo entre os pares)
    const p = (exp.anguloPares || 115) / 2 * DEG;
    return { ligantes, pares: [[0, c(p), s(p)], [0, c(p), -s(p)]] };
  }
  if (n === 3 && E === 1 && exp.angulo){
    const cos2 = (c(exp.angulo * DEG) + 0.5) / 1.5, a = Math.acos(Math.sqrt(cos2));
    const ligantes = [0, 1, 2].map(k => [s(a) * c((90 + 120 * k) * DEG), -c(a), s(a) * s((90 + 120 * k) * DEG)]);
    return { ligantes, pares: [[0, 1, 0]] };
  }
  if (n === 4 && E === 0 && exp.angulo){ // ex.: CHCl3 — 1º ligante no topo; ângulo entre os 3 iguais
    const cos2 = (c(exp.angulo * DEG) + 0.5) / 1.5, a = Math.acos(Math.sqrt(cos2));
    return { ligantes: [[0, 1, 0], ...[0, 1, 2].map(k => [s(a) * c((90 + 120 * k) * DEG), -c(a), s(a) * s((90 + 120 * k) * DEG)])], pares: [] };
  }
  if (n === 3 && E === 0 && exp.angulo){ // ex.: CH2O — o ângulo é entre os 2 ligantes iguais (os 2 últimos)
    const t = exp.angulo / 2 * DEG;
    return { ligantes: [[0, 1, 0], [-s(t), -c(t), 0], [s(t), -c(t), 0]], pares: [] };
  }
  if (n === 4 && E === 1 && exp.axax && exp.eqeq){
    const d = (180 - exp.axax) / 2 * DEG, b = exp.eqeq / 2 * DEG;
    return { ligantes: [[-s(d), c(d), 0], [-s(d), -c(d), 0], [-c(b), 0, s(b)], [-c(b), 0, -s(b)]],
             pares: [[1, 0, 0]] };
  }
  if (n === 3 && E === 2 && exp.axeq){
    const C = exp.axeq * DEG;
    return { ligantes: [[-c(C), s(C), 0], [-c(C), -s(C), 0], [-1, 0, 0]],
             pares: [[0.5, 0, Math.sqrt(3) / 2], [0.5, 0, -Math.sqrt(3) / 2]] };
  }
  if (n === 5 && E === 1 && exp.axbase){
    const B = exp.axbase * DEG;
    return { ligantes: [[0, 1, 0], ...[0, 1, 2, 3].map(k => [s(B) * c(90 * k * DEG), c(B), s(B) * s(90 * k * DEG)])],
             pares: [[0, -1, 0]] };
  }
  return direcoesIdeais(n, E);
}

/* Ângulos entre ligantes, agrupados (um representante de cada tipo).
   Devolve [{ i, j, valor }] ordenado do menor para o maior. */
export function angulosRepresentativos(dirs, tolerancia = 1.5){
  const grupos = [];
  for (let i = 0; i < dirs.length; i++) for (let j = i + 1; j < dirs.length; j++) {
    const a = v.angulo(dirs[i], dirs[j]);
    const g = grupos.find(g => Math.abs(g.valor - a) < tolerancia);
    if (!g) grupos.push({ i, j, valor: a });
  }
  return grupos.sort((a, b) => a.valor - b.valor);
}

/* Arestas do poliedro formado pelas pontas das direções (para desenhar a geometria). */
export function arestasPoliedro(dirs){
  const n = dirs.length;
  if (n === 2) return [[0, 1]];
  const lim = n === 7 ? 100 : (n >= 5 ? 150 : 179);
  const out = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (v.angulo(dirs[i], dirs[j]) < lim) out.push([i, j]);
  return out;
}

/* Pares isolados de um átomo terminal: apontam para fora, longe da ligação.
   fora = direção do átomo central → átomo terminal. */
export function direcoesParesTerminais(fora, k){
  const a = v.norm(fora), p = perpendicular(a), q = v.cross(a, p);
  if (k <= 0) return [];
  if (k === 1) return [a];
  const ang = (k === 2 ? 60 : 70.53) * DEG; // abertura em relação ao eixo "para fora"
  return Array.from({ length: k }, (_, i) => {
    const az = (360 / k) * i * DEG;
    const lado = v.add(v.mul(p, Math.cos(az)), v.mul(q, Math.sin(az)));
    return v.norm(v.add(v.mul(a, Math.cos(ang)), v.mul(lado, Math.sin(ang))));
  });
}

/* ---------- animação da repulsão ----------
   Pontos numa esfera se repelem; os pares isolados repelem mais (par isolado–par isolado >
   par isolado–par ligante > par ligante–par ligante). Serve para MOSTRAR a tendência, não para medir.
   tipos: array de "L" (ligante) e "E" (par isolado). Devolve um objeto com passo() e posicoes. */
export function simuladorRepulsao(tipos, semente = 7){
  let x = semente;
  const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647;
  const P = tipos.map(() => v.norm([rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]));
  const peso = (a, b) => (a === "E" && b === "E") ? 1.9 : (a === "E" || b === "E") ? 1.4 : 1.0;
  return {
    posicoes: P,
    tipos,
    passo(dt = 0.04){
      const F = P.map(() => [0, 0, 0]);
      for (let i = 0; i < P.length; i++) for (let j = 0; j < P.length; j++) {
        if (i === j) continue;
        const d = v.sub(P[i], P[j]), r = Math.max(v.len(d), 0.05);
        F[i] = v.add(F[i], v.mul(d, peso(tipos[i], tipos[j]) / (r * r * r)));
      }
      let mov = 0;
      for (let i = 0; i < P.length; i++) {
        // só a componente tangente à esfera
        const t = v.sub(F[i], v.mul(P[i], v.dot(F[i], P[i])));
        const novo = v.norm(v.add(P[i], v.mul(t, dt)));
        mov += v.len(v.sub(novo, P[i]));
        P[i] = novo;
      }
      return mov;
    },
    energia(){
      let e = 0;
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++)
        e += peso(tipos[i], tipos[j]) / Math.max(v.len(v.sub(P[i], P[j])), 0.05);
      return e;
    }
  };
}

/* Escolhe a semente (o ponto de partida ao acaso) da animação.
   O modelo simples de cargas numa esfera tem mais de um "vale": partindo do acaso, ele pode parar num arranjo
   que o VSEPR não prevê (por exemplo, o XeF2 dobrado ou os pares do XeF4 lado a lado). Para não ensinar errado,
   o programa testa partidas sem mostrar e devolve a primeira que termina no mesmo arranjo que o VSEPR,
   comparando todos os ângulos (ligante–ligante, ligante–par e par–par) com o arranjo certo relaxado.
   tipos: "L"… depois "E"…, na mesma ordem de direcoesIdeais. */
export function sementeVSEPR(tipos, base = 1 + Math.floor(Math.random() * 9999), { tentativas = 80, passos = 3000, tolerancia = 4 } = {}){
  const n = tipos.filter(t => t === "L").length, E = tipos.length - n;
  if (!E || !FORMAS[`${n},${E}`]) return base;     // sem par isolado, qualquer partida chega ao lugar certo
  const assinatura = s => {
    const g = { LL: [], LE: [], EE: [] };
    for (let i = 0; i < tipos.length; i++) for (let j = i + 1; j < tipos.length; j++)
      g[[tipos[i], tipos[j]].sort().join("").replace("EL", "LE")].push(v.angulo(s.posicoes[i], s.posicoes[j]));
    return [...g.LL.sort((a, b) => a - b), ...g.LE.sort((a, b) => a - b), ...g.EE.sort((a, b) => a - b)];
  };
  const d = direcoesIdeais(n, E), certo = simuladorRepulsao(tipos, 1);
  [...d.ligantes, ...d.pares].forEach((p, i) => { certo.posicoes[i] = v.norm(v.add(p, [0.01 * i, 0.013, -0.007 * i])); });
  for (let k = 0; k < passos; k++) certo.passo(0.03);
  const alvo = assinatura(certo);
  for (let t = 0; t < tentativas; t++) {
    const semente = 1 + (base + t * 7919) % 2147483000, s = simuladorRepulsao(tipos, semente);
    for (let k = 0; k < passos; k++) s.passo(0.03);
    if (assinatura(s).every((a, i) => Math.abs(a - alvo[i]) < tolerancia)) return semente;
  }
  return base;
}

/* Repulsões a 90° (critério da Fig. 3.4) – usado para explicar por que o par isolado fica no equador. */
export function contarRepulsoes90(dirsPares, dirsLig){
  let n = 0;
  for (const p of dirsPares) for (const l of dirsLig) if (Math.abs(v.angulo(p, l) - 90) < 2) n++;
  return n;
}

/* Casco convexo (envoltória) de poucos pontos, usado nos poliedros do visor 3D.
   Cada face guarda só os cantos, em ordem: um ponto no meio da face ou de uma aresta fica de fora. */
export function casco(P){
  const n = P.length, eps = 1e-3, planos = new Map();
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    let N = v.cross(v.sub(P[j], P[i]), v.sub(P[k], P[i]));
    if (v.len(N) < 1e-6) continue;
    N = v.norm(N);
    const d = v.dot(N, P[i]);
    let pos = 0, neg = 0;
    for (let m = 0; m < n; m++) { const s = v.dot(N, P[m]) - d; if (s > eps) pos++; else if (s < -eps) neg++; }
    if (pos && neg) continue;
    const sinal = pos ? -1 : 1; // normal para fora
    const Nn = v.mul(N, sinal), dn = d * sinal;
    const chave = (pos || neg) ? Nn.map(x => x.toFixed(2)).join(",") + "|" + dn.toFixed(2)
                               : Nn.map(x => Math.abs(x).toFixed(2)).join(",") + "|" + Math.abs(dn).toFixed(2);
    if (!planos.has(chave)) planos.set(chave, { N: Nn, idx: new Set() });
    const pl = planos.get(chave);
    for (let m = 0; m < n; m++) if (Math.abs(v.dot(N, P[m]) - d) <= eps) pl.idx.add(m);
  }
  const faces = [], arestas = new Set();
  for (const { N, idx } of planos.values()) {
    const ids = [...idx];
    const c = ids.reduce((s, i) => v.add(s, P[i]), [0, 0, 0]).map(x => x / ids.length);
    const u = v.norm(v.sub(P[ids[0]], c)), w = v.cross(N, u);
    // contorno da face (cadeia monótona em 2D): só os cantos ficam; um ponto no meio da face
    // (o Xe do XeF4, o B do BF3) ou no meio de uma aresta não entra, senão o contorno passaria por ele
    const q = ids.map(i => [v.dot(v.sub(P[i], c), u), v.dot(v.sub(P[i], c), w), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const giro = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const meia = lista => { const h = []; for (const p of lista) { while (h.length > 1 && giro(h[h.length - 2], h[h.length - 1], p) <= 1e-6) h.pop(); h.push(p); } h.pop(); return h; };
    const contorno = [...meia(q), ...meia([...q].reverse())].map(p => p[2]);
    if (contorno.length < 3) continue;
    ids.length = 0; ids.push(...contorno);
    faces.push(ids);
    ids.forEach((a, t) => { const b = ids[(t + 1) % ids.length]; arestas.add(a < b ? a + "-" + b : b + "-" + a); });
  }
  if (!faces.length && n >= 2) { // colinear: liga os extremos
    let melhor = [0, 1], dm = -1;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const d = v.len(v.sub(P[i], P[j])); if (d > dm) { dm = d; melhor = [i, j]; } }
    arestas.add(melhor.join("-"));
  }
  return { faces, arestas: [...arestas].map(s => s.split("-").map(Number)) };
}
