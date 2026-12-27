/* =========================================================
   OrganiLab 3D · nome sistemático (IUPAC, em português)
   Nomeia só o que as regras abaixo cobrem com segurança: cadeias abertas e um anel simples, com ramos alquila
   simples e as funções da plataforma. Fora disso devolve { ok:false, motivo }: nunca chuta um nome.
   Locantes logo antes da parte que indicam (recomendações de 1993 e 2013): butan-2-ol, pent-1-eno.
   Opção { iupac: 2013 }: a cadeia principal é sempre a mais longa (e o anel vence a cadeia aberta);
   a ligação dupla ou tripla que ficar fora dela vira ramo: metilideno, etilideno, etenil, etinil, prop-2-en-1-il…
   Sem a opção, esses casos (em que as edições divergem) não recebem nome.
   ========================================================= */
import { preparar, verificar, funcoes, aneis, aromaticos, FUNCOES, estereo, funcaoPrincipal } from "./estrutura.js";

const RAIZ = ["", "met", "et", "prop", "but", "pent", "hex", "hept", "oct", "non", "dec", "undec", "dodec",
  "tridec", "tetradec", "pentadec", "hexadec", "heptadec", "octadec", "nonadec", "icos", "henicos", "docos"]; // até 22 carbonos
const MULT = ["", "", "di", "tri", "tetra", "penta", "hexa"], MULTC = ["", "", "bis", "tris", "tetraquis"];
class Fora extends Error {}
const fora = t => { throw new Fora(t); };
const vogal = s => /^[aeiouáéíóú]/i.test(s);
/* une duas partes de palavra seguindo a ortografia (hífen antes de h e entre vogais iguais; ss e rr) */
function unir(a, b){
  if (!a || !b) return a + b;
  const f = a.at(-1), i = b[0];
  if (/[-(]/.test(f) || /[-)\d]/.test(i)) return a + b;
  if (i === "h" || (vogal(f) && f === i)) return a + "-" + b;
  if (vogal(f) && (i === "s" || i === "r")) return a + i + b;
  return a + b;
}
const complexo = n => /^\d|\(|-/.test(n) || /^(metil|etil|propil|butil|fenil)(amino|sulfanil|sulfinil|sulfonil)$/.test(n);
const chaveAlfa = n => n.replace(/^[\d,\-()NS]+/, "").replace(/^terc-/, "").replace(/[()]/g, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const cmpLista = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? 0) - (b[i] ?? 0); if (d) return d; } return 0; };

export function nomear(m, op = {}){
  const er = verificar(m).filter(e => e.nivel === "erro");
  if (er.length) return { ok: false, motivo: "Corrija a estrutura primeiro: " + er[0].texto };
  if (!m.atomos.length) return { ok: false, motivo: "Desenhe uma estrutura para receber o nome." };
  try { return { ok: true, ...montarNome(m, op) }; }
  catch (e) { if (e instanceof Fora) return { ok: false, motivo: e.message }; throw e; }
}

function montarNome(m, op = {}){
  const G = preparar(m), { el, pes: P, h } = G, C = i => el[i] === "C", v13 = op.iupac === 2013;
  if (!el.includes("C")) fora("A estrutura não tem carbono: não é um composto orgânico.");
  const fs = funcoes(m, G), an = aneis(G), ar = aromaticos(G, an), noAnel = new Set(an.flat()), arom = new Set(ar.flat());
  const ruim = fs.find(x => !x.f); if (ruim) fora(`A estrutura tem um ${ruim.texto}. O nome automático não cobre esse caso.`);
  for (const f of ["anidrido", "sulfonamida", "imina", "nhetero"]) if (fs.some(x => x.f === f)) fora(`${FUNCOES[f].nome}: a função foi identificada, mas o nome automático ainda não cobre esse grupo.`);
  if (an.length > 1 && an.some((a, i) => an.some((b, j) => j > i && a.some(x => b.includes(x))))) fora("Há anéis fundidos ou com átomos em comum. Esses nomes seguem regras próprias que o construtor não cobre.");
  if (an.some(a => a.some(i => !C(i)))) fora("Há um anel com O, N ou S (heterociclo). Esses nomes seguem regras próprias que o construtor não cobre.");
  if (an.some(a => a.length < 3 || a.length > 8)) fora("O anel é grande demais para o nome automático.");

  /* ---------- ramos simples ---------- */
  // conjunto de carbonos do ramo que começa em i, vindo de "de"
  function alquila(i, de){
    if (!C(i)) fora("Há um ramo com heteroátomos que o nome automático não cobre.");
    if (noAnel.has(i)) {
      const a = an.find(x => x.includes(i));
      if (a.some(k => P[k].some(x => !a.includes(x.j) && !(k === i && x.j === de)))) fora("Há um anel com ramos dentro de outro ramo. O nome automático não cobre esse caso.");
      if (arom.has(i)) return "fenil";
      if (a.some(k => P[k].some(x => x.ordem > 1))) fora("Há um anel insaturado como ramo. O nome automático não cobre esse caso.");
      return "ciclo" + (a.length === 6 ? "ex" : RAIZ[a.length]) + "il";
    }
    const f = P[i].filter(x => x.j !== de);
    if (v13) { const al = alquenila(i, de); if (al) return al; }
    if (f.some(x => x.ordem > 1 || !C(x.j))) fora("Há um ramo com ligação múltipla ou com outra função. O nome automático não cobre esse caso.");
    const reta = (a, p) => { let n = 1; for (;;) { const v = P[a].filter(x => x.j !== p); if (!v.length) return n; if (v.length > 1 || v[0].ordem > 1 || !C(v[0].j) || noAnel.has(v[0].j)) return null; p = a; a = v[0].j; n++; } };
    if (f.length === 1 && arom.has(f[0].j)) { alquila(f[0].j, i); return "benzil"; }
    const r = f.map(x => reta(x.j, i));
    if (!f.length) return "metil";
    if (f.length === 1 && r[0]) return RAIZ[r[0] + 1] ? RAIZ[r[0] + 1] + "il" : fora("O ramo é comprido demais.");
    if (f.length === 2 && r.every(x => x === 1)) return "propan-2-il";
    if (f.length === 2 && r.includes(1) && r.includes(2)) return "butan-2-il";
    if (f.length === 3 && r.every(x => x === 1)) return "terc-butil";
    if (f.length === 1) { const g = P[f[0].j].filter(x => x.j !== i); const ponta = x => x.ordem === 1 && C(x.j) && P[x.j].length === 1;
      if (g.length === 2 && g.every(ponta)) return "2-metilpropil";
      if (g.length === 1 && g[0].ordem === 1 && C(g[0].j) && !noAnel.has(g[0].j)) { const t = P[g[0].j].filter(x => x.j !== f[0].j); if (t.length === 2 && t.every(ponta)) return "3-metilbutil"; } }
    fora("Há um ramo muito ramificado. O nome automático só usa ramos simples (metil, etil, propil, propan-2-il, terc-butil, fenil…).");
  }
  // (2013) ramo reto com uma ligação dupla ou tripla, preso pela ponta: etenil, etinil, prop-2-en-1-il…
  function alquenila(i, de){
    let a = i, p = de, n = 1; const ord = [];
    for (;;) {
      const v = P[a].filter(x => x.j !== p);
      if (!v.length) break;
      if (v.length > 1 || !C(v[0].j) || noAnel.has(v[0].j)) return null;
      ord.push(v[0].ordem); p = a; a = v[0].j; n++;
    }
    const mult = ord.map((o, k) => [o, k + 1]).filter(([o]) => o > 1);
    if (mult.length !== 1) return null;
    const [o, k] = mult[0], s = o === 2 ? "en" : "in";
    if (!RAIZ[n]) fora("O ramo é comprido demais.");
    return n === 2 ? "et" + s + "il" : `${RAIZ[n]}-${k}-${s}-1-il`;
  }
  // (2013) carbono do ramo preso à cadeia por ligação dupla: metilideno, etilideno, propilideno…
  function ilideno(k, i){
    let a = k, p = i, n = 1;
    for (;;) {
      const v = P[a].filter(x => x.j !== p);
      if (!v.length) break;
      if (v.length > 1 || v[0].ordem > 1 || !C(v[0].j) || noAnel.has(v[0].j)) fora("Há um ramo preso por ligação dupla que o nome automático não cobre.");
      p = a; a = v[0].j; n++;
    }
    if (!RAIZ[n]) fora("O ramo é comprido demais.");
    return RAIZ[n] + "ilideno";
  }
  const oxi = r => ({ metil: "metoxi", etil: "etoxi", propil: "propoxi", butil: "butoxi", fenil: "fenoxi", "terc-butil": "terc-butoxi" }[r] || r + "oxi");
  // prefixo de um vizinho k ligado ao átomo i da cadeia principal
  function prefixo(k, i, ordem){
    const e = el[k], viz = P[k].filter(x => x.j !== i);
    if (e === "C") {
      if (viz.length === 1 && viz[0].ordem === 3 && el[viz[0].j] === "N") return "ciano";
      if (ordem === 2 && v13 && !noAnel.has(k)) return ilideno(k, i);
      return ordem === 1 ? alquila(k, i) : fora("Há uma ligação dupla entre a cadeia principal e um ramo. O nome automático não cobre esse caso.");
    }
    if (e === "O") return ordem === 2 ? "oxo" : !viz.length ? "hidroxi" : C(viz[0].j) ? oxi(alquila(viz[0].j, k)) : fora("Há um oxigênio em um arranjo que o nome automático não cobre.");
    if (e === "S") {
      const o = viz.filter(x => el[x.j] === "O" && x.ordem === 2), c = viz.filter(x => C(x.j));
      if (o.length + c.length !== viz.length) fora("Há um enxofre em um arranjo que o nome automático não cobre.");
      if (!viz.length) return "sulfanil";
      return c.length === 1 ? alquila(c[0].j, k) + ["sulfanil", "sulfinil", "sulfonil"][o.length] : fora("Há um enxofre em um arranjo que o nome automático não cobre.");
    }
    if (e === "N") {
      if (G.q[k] > 0) return "nitro";
      if (ordem > 1 || viz.some(x => x.ordem > 1 || !C(x.j))) fora("Há um nitrogênio em um arranjo que o nome automático não cobre.");
      const r = viz.map(x => alquila(x.j, k));
      if (!r.length) return "amino";
      if (r.length === 1) return r[0] + "amino";
      return r[0] === r[1] ? (complexo(r[0]) ? `bis(${r[0]})amino` : "di" + r[0] + "amino") : fora("Há uma amina com dois ramos diferentes. O nome automático não cobre esse caso.");
    }
  }

  /* ---------- função principal ---------- */
  const pr = funcaoPrincipal(fs), tipo = pr && (["fenol", "enol"].includes(pr.f) ? "alcool" : pr.f);
  const dis = fs.find(x => x.f === "dissulfeto");
  if (dis) {
    if (fs.length > 1) fora("Dissulfeto junto com outra função: o nome automático não cobre esse caso.");
    const [c1, s1, s2, c2] = dis.atomos, r = [alquila(c1, s1), alquila(c2, s2)].sort((a, b) => chaveAlfa(a) < chaveAlfa(b) ? -1 : 1);
    return { nome: r[0] === r[1] ? (complexo(r[0]) ? `bis(${r[0]})` : "di" + r[0]) + "dissulfano" : `${r[0]}(${r[1]})dissulfano`, passos: ["Dissulfeto: os dois ramos são citados antes de “dissulfano” (a cadeia S–S)."], principal: [], locantes: {}, avisos: [] };
  }
  const grupos = fs.filter(x => tipo && (x.f === tipo || (tipo === "alcool" && ["fenol", "enol"].includes(x.f))));
  if (["ester", "amida", "sulfonico"].includes(tipo) && grupos.length > 1) fora(`Há mais de um grupo ${FUNCOES[tipo].nome.toLowerCase()}. O nome automático cobre só um.`);
  if (tipo !== "ester" && fs.some(x => x.f === "ester")) fora("Há um éster junto com uma função de maior prioridade. O nome automático não cobre esse caso.");
  if (tipo !== "amida" && fs.some(x => x.f === "amida")) fora("Há uma amida junto com uma função de maior prioridade. O nome automático não cobre esse caso.");
  if (tipo !== "acido" && tipo !== "sulfonico" && fs.some(x => x.f === "sulfonico")) fora("Combinação de funções que o nome automático não cobre.");
  if (tipo === "acido" && fs.some(x => x.f === "sulfonico")) fora("Ácido carboxílico com ácido sulfônico: o nome automático não cobre esse caso.");
  if (tipo === "amina" && grupos.length > 1 && grupos.some(g => g.classe !== "Primária")) fora("Há mais de uma amina com ramos no nitrogênio. O nome automático não cobre esse caso.");

  // cada opção: { ponto: carbono que recebe o locante, noC: carbono do grupo conta na cadeia?, atomos do grupo }
  const terminal = ["acido", "ester", "amida", "nitrila", "aldeido"].includes(tipo);
  const alvos = grupos.map(g => {
    const c = g.centro;
    if (terminal) return [{ c, het: g.atomos.filter(a => a !== c) }];
    if (tipo === "cetona") return [{ c, het: [g.atomos[1]] }];
    if (tipo === "alcool") return [{ c, het: [g.atomos.at(-1)] }];
    if (tipo === "tiol") return [{ c, het: [g.atomos[1]] }];
    if (tipo === "sulfonico") return [{ c: P[c].find(x => C(x.j)).j, het: g.atomos }];
    return P[c].map(x => ({ c: x.j, het: [c] })); // amina: qualquer um dos carbonos do N pode abrigar a cadeia principal
  });

  /* ---------- cadeias candidatas ---------- */
  const cand = [];
  const abertos = [...Array(G.n).keys()].filter(i => C(i) && !noAnel.has(i));
  const caminhos = [];
  abertos.forEach(a => {
    const pilha = [[a]];
    while (pilha.length) { const p = pilha.pop(); caminhos.push(p); P[p.at(-1)].forEach(x => { if (C(x.j) && !noAnel.has(x.j) && !p.includes(x.j)) pilha.push([...p, x.j]); }); }
  });
  const cianoC = new Set(tipo === "nitrila" ? [] : fs.filter(x => x.f === "nitrila").map(x => x.centro));
  for (const p of caminhos) {
    if (p.some(i => cianoC.has(i))) continue;
    const pos = new Map(p.map((i, k) => [i, k + 1]));
    cand.push(...opcoes(p, pos, false));
  }
  for (const a of an) for (let s = 0; s < a.length; s++) for (const d of [1, -1]) {
    const p = a.map((_, k) => a[(s + d * k + a.length * 2) % a.length]);
    cand.push(...opcoes(p, new Map(p.map((i, k) => [i, k + 1])), true));
  }
  function opcoes(p, pos, anel){
    const usados = [];
    for (const g of alvos) {
      const ok = g.find(o => pos.has(o.c)) || (anel && terminal ? g.filter(o => P[o.c].some(x => pos.has(x.j))).map(o => ({ ...o, fora: o.c, c: P[o.c].find(x => pos.has(x.j)).j }))[0] : null);
      if (ok) usados.push(ok);
    }
    if (tipo && !usados.length) return [];
    const n = p.length, seq = p.map((a, k) => k < n - 1 ? P[a].find(x => x.j === p[k + 1]).ordem : anel ? P[a].find(x => x.j === p[0]).ordem : 1);
    const ehBenz = anel && p.every(i => arom.has(i));
    const din = [], tri = [];
    if (!ehBenz) seq.forEach((o, k) => { if (o === 2) din.push(k + 1); if (o === 3) tri.push(k + 1); });
    return [{ p, pos, anel, benz: ehBenz, usados, n, din, tri }];
  }
  if (!cand.length) fora("Não foi possível definir a cadeia principal com segurança.");

  const maxP = Math.max(...cand.map(c => c.usados.length));
  let L = cand.filter(c => c.usados.length === maxP);
  if (L.some(c => c.anel)) {
    const maiorAberta = Math.max(0, ...L.filter(c => !c.anel).map(c => c.n));
    const anelN = Math.max(...L.filter(c => c.anel).map(c => c.n));
    if (maiorAberta > anelN && !v13) fora("A cadeia aberta é maior que o anel, e as edições da IUPAC divergem sobre qual dos dois é o principal.");
    L = L.filter(c => c.anel);
    if (an.length > 1 && L.some(c => c.benz) && L.some(c => !c.benz)) fora("Há dois anéis diferentes disputando a posição principal. O nome automático não cobre esse caso.");
  }
  const maxN = Math.max(...L.map(c => c.n)), ins = c => c.din.length + c.tri.length, maxI = Math.max(...L.map(ins));
  L = L.filter(c => c.n === maxN);
  if (Math.max(...L.map(ins)) < maxI && !v13) fora("A cadeia mais longa não contém todas as ligações múltiplas. As edições da IUPAC (1979/1993 e 2013) escolhem cadeias diferentes nesse caso, então o nome não é dado.");
  const maxIL = Math.max(...L.map(ins)); L = L.filter(c => ins(c) === maxIL);
  const maxD = Math.max(...L.map(c => c.din.length)); L = L.filter(c => c.din.length === maxD);

  // ramos de cada candidata
  let falha = null;
  L = L.map(c => {
    try {
      const doGrupo = new Set(c.usados.flatMap(u => [...u.het, ...(u.fora !== undefined ? [u.fora] : [])]));
      const subs = [];
      c.p.forEach(i => P[i].forEach(x => { if (!c.pos.has(x.j) && !doGrupo.has(x.j)) subs.push({ loc: c.pos.get(i), nome: prefixo(x.j, i, x.ordem) }); }));
      const ns = [];
      if (tipo === "amida" || tipo === "amina") c.usados.forEach(u => { const N = u.het.find(a => el[a] === "N"), deC = u.fora ?? u.c; P[N].forEach(x => { if (x.j !== deC) ns.push({ loc: "N", nome: alquila(x.j, N) }); }); });
      return { ...c, subs, ns, lp: c.usados.map(u => c.pos.get(u.c)).sort((a, b) => a - b), li: [...c.din, ...c.tri].sort((a, b) => a - b) };
    } catch (e) { if (!(e instanceof Fora)) throw e; falha = e; return null; }
  }).filter(Boolean);
  if (!L.length) throw falha;
  // a melhor candidata não pode ter sido descartada por causa de um ramo difícil
  const ordena = (a, b) => cmpLista(a.lp, b.lp) || cmpLista(a.li, b.li) || cmpLista(a.din, b.din) || (b.subs.length + b.ns.length) - (a.subs.length + a.ns.length)
    || cmpLista(a.subs.map(s => s.loc).sort((x, y) => x - y), b.subs.map(s => s.loc).sort((x, y) => x - y))
    || cmpLista(alfa(a.subs).map(s => s.loc), alfa(b.subs).map(s => s.loc));
  const alfa = s => [...s].sort((x, y) => chaveAlfa(x.nome) < chaveAlfa(y.nome) ? -1 : chaveAlfa(x.nome) > chaveAlfa(y.nome) ? 1 : x.loc - y.loc);
  if (falha) throw falha;
  L.sort(ordena);
  const c = L[0];

  // (2013) a ligação dupla ou tripla ficou num ramo da cadeia escolhida
  const foraDaCadeia = c.subs.some(s => /ilideno$|^et(en|in)il$|-(en|in)-1-il$/.test(s.nome));
  /* ---------- escrita ---------- */
  const itens = [...c.subs, ...c.ns], porNome = new Map();
  itens.forEach(s => porNome.set(s.nome, [...(porNome.get(s.nome) || []), s.loc]));
  const nP = c.usados.length;
  const posicionais = c.subs.length + (terminal && !c.anel ? 0 : nP) + c.li.length;
  // sem números quando só há uma posição possível (etanol, etenol, cicloexanol)
  const semLoc = c.n === 1 || (c.n === 2 && !(terminal && c.subs.length) && posicionais - c.li.length <= 1) || (c.anel && posicionais <= 1);
  let pre = "";
  [...porNome.entries()].sort((a, b) => chaveAlfa(a[0]) < chaveAlfa(b[0]) ? -1 : 1).forEach(([nome, locs]) => {
    const k = locs.length, par = (nome === "sulfanil" && k > 1) || complexo(nome) && nome !== "terc-butil" && nome !== "terc-butoxi" || (nome.startsWith("terc-") && k > 1), cx = par || nome.startsWith("terc-");
    if (k > 4) fora("Há ramos repetidos demais para o nome automático.");
    const txt = par ? `${MULTC[k]}(${nome})` : k > 1 ? unir(MULT[k], nome) : nome;
    const ls = locs.sort((a, b) => a === "N" ? -1 : a - b);
    const mostra = ls.filter(l => l === "N" || !semLoc);
    const bloco = mostra.length ? `${mostra.join(",")}-${txt}` : txt;
    pre = !pre ? bloco : mostra.length ? `${pre}-${bloco}` : unir(pre, bloco);
  });
  const loc = l => semLoc ? "" : `-${l.join(",")}-`;
  const insat = () => { // "an", "-2-en", "a-1,3-dien"…
    if (!c.li.length) return "an";
    let t = "";
    if (c.din.length) t += (c.din.length > 1 ? "a" : "") + loc(c.din) + (MULT[c.din.length] || "") + "en";
    if (c.tri.length) t += (c.tri.length > 1 && !c.din.length ? "a" : "") + loc(c.tri) + (MULT[c.tri.length] || "") + "in";
    return t;
  };
  const raiz = c.anel ? "ciclo" + (c.n === 6 ? "ex" : RAIZ[c.n]) : RAIZ[c.n] || fora("A cadeia principal tem mais de 22 carbonos.");
  const uneSuf = (base, l, s) => { // base sem o "o" final
    const b = vogal(s) ? base : base + "o";
    return l ? b + l + s : unir(b, s);
  };
  let corpo, antes = "", depois = "";
  const SUF = { acido: "oico", ester: "oato", amida: "amida", nitrila: "nitrila", aldeido: "al", cetona: "ona", alcool: "ol", tiol: "tiol", amina: "amina", sulfonico: "sulfônico" };
  const mult = MULT[nP];
  if (tipo === "acido" || tipo === "sulfonico") antes = "ácido ";
  if (tipo === "ester") { const g = grupos[0], O = g.atomos[2]; depois = " de " + alquila(g.alcoxi, O) + "a"; }
  const lp = c.lp.length && !semLoc ? `-${c.lp.join(",")}-` : "";
  if (c.benz) {
    const um = nP === 1;
    if (!tipo) corpo = "benzeno";
    else if (um && tipo === "alcool") corpo = "fenol";
    else if (um && tipo === "amina") corpo = "anilina";
    else if (um && terminal) corpo = { acido: "benzoico", ester: "benzoato", amida: "benzamida", nitrila: "benzonitrila", aldeido: "benzaldeído" }[tipo];
    else { const s = { acido: "carboxílico", aldeido: "carbaldeído", nitrila: "carbonitrila", alcool: "ol", tiol: "tiol", amina: "amina", sulfonico: "sulfônico" }[tipo]; corpo = lp ? "benzeno" + lp + mult + s : unir("benzeno", mult + s); }
  } else if (c.anel && terminal) {
    const s = { acido: "carboxílico", ester: "carboxilato", amida: "carboxamida", nitrila: "carbonitrila", aldeido: "carbaldeído" }[tipo];
    corpo = uneSuf(raiz + insat(), lp, mult + s);
  } else if (!tipo) corpo = raiz + insat() + "o";
  else if (terminal) corpo = uneSuf(raiz + insat(), "", mult + SUF[tipo]);
  else corpo = uneSuf(raiz + insat(), lp, mult + SUF[tipo]);
  // em anéis nomeados por inteiro (fenol, anilina, benzoico), o grupo principal é sempre o carbono 1
  const nome = antes + (pre ? unir(pre, corpo) : corpo) + depois;

  /* ---------- explicação passo a passo ---------- */
  const passos = [];
  passos.push(pr ? `Função principal: ${FUNCOES[pr.f].nome.toLowerCase()}${fs.filter(x => x.f !== pr.f).length ? ", a de maior prioridade entre as funções presentes" : ""}. Ela define a terminação do nome.` : "Nenhuma função com terminação própria: o nome termina em “o” e os grupos entram como prefixos.");
  passos.push(c.anel ? `Parte principal: o anel de ${c.n} carbonos${c.benz ? " (benzênico)" : ""}.` : `Cadeia principal: ${c.n} carbono${c.n > 1 ? "s" : ""} → raiz “${RAIZ[c.n]}”.`);
  if (c.li.length) passos.push(`Ligações múltiplas entre carbonos: ${c.din.length ? `dupla no carbono ${c.din.join(" e ")} (“en”)` : ""}${c.din.length && c.tri.length ? "; " : ""}${c.tri.length ? `tripla no carbono ${c.tri.join(" e ")} (“in”)` : ""}.`);
  if (!semLoc && posicionais) passos.push(`Numeração: começa pelo lado que dá os menores números ${nP ? "à função principal" : c.li.length ? "às ligações múltiplas" : "aos ramos"}${nP && !terminal ? ` (carbono ${c.lp.join(" e ")})` : ""}.`);
  if (foraDaCadeia) passos.push("IUPAC 2013: a cadeia principal é a mais longa, mesmo quando a ligação dupla ou tripla fica de fora. Essa ligação passa a fazer parte de um ramo (por exemplo, metilideno =CH₂ ou etenil –CH=CH₂).");
  if (itens.length) passos.push(`Ramos e grupos, em ordem alfabética: ${[...porNome.entries()].map(([n, l]) => `${n} (${l.map(x => x === "N" ? "no nitrogênio" : "C" + x).join(", ")})`).join("; ")}.`);
  if (tipo === "ester") passos.push("No éster, a parte que veio do ácido termina em “oato” e a parte ligada ao oxigênio termina em “ila”.");
  const st = estereo(m), avisos = [];
  if (st.quirais.length) avisos.push(`Há ${st.quirais.length === 1 ? "um carbono quiral" : st.quirais.length + " carbonos quirais"}: o nome não indica a configuração (R ou S), que depende do arranjo no espaço.`);
  if (st.duplas.length) avisos.push("Há ligação dupla com isomeria geométrica: o nome não indica a configuração (E ou Z).");
  return { nome, passos, principal: c.p, locantes: Object.fromEntries(c.p.map((i, k) => [i, k + 1])), avisos, foraDaCadeia };
}
