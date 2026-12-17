/* =========================================================
   OrganiLab 3D · estrutura molecular (sem DOM, testável no node)
   Estrutura = { atomos:[{el,x,y,q?}], ligacoes:[{a,b,ordem}] }.
   O H pode ser desenhado ou ficar implícito. q é carga formal (só no grupo nitro).
   ========================================================= */
export const VALENCIA = { H: 1, C: 4, N: 3, O: 2, S: 2 };
export const NOME_EL = { H: "hidrogênio", C: "carbono", N: "nitrogênio", O: "oxigênio", S: "enxofre" };
const plural = (n, s, p = s + "s") => `${n} ${n === 1 ? s : p}`;

/* ---------- tabela das funções ---------- */
/* prioridade: ordem da IUPAC para escolher a função principal (1 = maior). null = só entra como prefixo. */
export const FUNCOES = {
  acido:       { nome: "Ácido carboxílico", plural: "Ácidos carboxílicos", cat: "ox", grupo: "–COOH", prioridade: 1, sufixo: "ácido …oico", prefixo: "carboxi-", def: "Carboxila: no mesmo carbono, uma carbonila (C=O) e uma hidroxila (–OH)." },
  sulfonico:   { nome: "Ácido sulfônico", plural: "Ácidos sulfônicos", cat: "s", grupo: "–SO₃H", prioridade: 2, sufixo: "ácido …sulfônico", prefixo: "sulfo-", def: "Enxofre ligado ao carbono, a dois oxigênios por ligação dupla e a uma hidroxila." },
  anidrido:    { nome: "Anidrido", plural: "Anidridos", cat: "ox", grupo: "–CO–O–CO–", prioridade: 3, sufixo: "anidrido …oico", prefixo: "—", def: "Duas carbonilas ligadas ao mesmo oxigênio." },
  ester:       { nome: "Éster", plural: "Ésteres", cat: "ox", grupo: "–COO–R", prioridade: 4, sufixo: "…oato de …ila", prefixo: "—", def: "Como um ácido carboxílico em que o H da hidroxila deu lugar a um carbono." },
  amida:       { nome: "Amida", plural: "Amidas", cat: "n", grupo: "–CO–N", prioridade: 5, sufixo: "…amida", prefixo: "—", def: "Nitrogênio ligado diretamente ao carbono de uma carbonila." },
  nitrila:     { nome: "Nitrila", plural: "Nitrilas", cat: "n", grupo: "–C≡N", prioridade: 6, sufixo: "…nitrila", prefixo: "ciano-", def: "Carbono e nitrogênio unidos por ligação tripla." },
  aldeido:     { nome: "Aldeído", plural: "Aldeídos", cat: "ox", grupo: "–CHO", prioridade: 7, sufixo: "…al", prefixo: "oxo- ou formil-", def: "Carbonila na ponta da cadeia: o carbono do C=O tem pelo menos um hidrogênio." },
  cetona:      { nome: "Cetona", plural: "Cetonas", cat: "ox", grupo: "–CO–", prioridade: 8, sufixo: "…ona", prefixo: "oxo-", def: "Carbonila no meio da cadeia: o carbono do C=O está ligado a dois carbonos." },
  alcool:      { nome: "Álcool", plural: "Álcoois", cat: "ox", grupo: "–OH", prioridade: 9, sufixo: "…ol", prefixo: "hidroxi-", def: "Hidroxila ligada a um carbono saturado (só com ligações simples)." },
  fenol:       { nome: "Fenol", plural: "Fenóis", cat: "ox", grupo: "Ar–OH", prioridade: 9, sufixo: "…ol (fenol)", prefixo: "hidroxi-", def: "Hidroxila ligada diretamente a um anel aromático." },
  enol:        { nome: "Enol", plural: "Enóis", cat: "ox", grupo: "C=C–OH", prioridade: 9, sufixo: "…en…ol", prefixo: "hidroxi-", def: "Hidroxila ligada a um carbono de ligação dupla C=C. Costuma estar em equilíbrio com um aldeído ou uma cetona." },
  tiol:        { nome: "Tiol", plural: "Tióis", cat: "s", grupo: "–SH", prioridade: 10, sufixo: "…tiol", prefixo: "sulfanil-", def: "O enxofre no lugar do oxigênio de um álcool: –SH ligado ao carbono." },
  amina:       { nome: "Amina", plural: "Aminas", cat: "n", grupo: "–NH₂, –NH–, –N–", prioridade: 11, sufixo: "…amina", prefixo: "amino-", def: "Nitrogênio ligado a um, dois ou três carbonos, sem carbonila vizinha." },
  imina:       { nome: "Imina", plural: "Iminas", cat: "n", grupo: "C=N", prioridade: 12, sufixo: "…imina", prefixo: "imino-", def: "Carbono e nitrogênio unidos por ligação dupla." },
  eter:        { nome: "Éter", plural: "Éteres", cat: "ox", grupo: "R–O–R", prioridade: null, sufixo: "—", prefixo: "…oxi-", def: "Oxigênio entre dois carbonos, nenhum deles de carbonila." },
  sulfeto:     { nome: "Sulfeto (tioéter)", plural: "Sulfetos (tioéteres)", cat: "s", grupo: "R–S–R", prioridade: null, sufixo: "—", prefixo: "…sulfanil-", def: "Enxofre entre dois carbonos." },
  dissulfeto:  { nome: "Dissulfeto", plural: "Dissulfetos", cat: "s", grupo: "R–S–S–R", prioridade: null, sufixo: "…dissulfano", prefixo: "—", def: "Dois enxofres ligados entre si, cada um com um carbono." },
  sulfoxido:   { nome: "Sulfóxido", plural: "Sulfóxidos", cat: "s", grupo: "R–SO–R", prioridade: null, sufixo: "—", prefixo: "…sulfinil-", def: "Enxofre ligado a dois carbonos e a um oxigênio." },
  sulfona:     { nome: "Sulfona", plural: "Sulfonas", cat: "s", grupo: "R–SO₂–R", prioridade: null, sufixo: "—", prefixo: "…sulfonil-", def: "Enxofre ligado a dois carbonos e a dois oxigênios." },
  nitro:       { nome: "Nitrocomposto", plural: "Nitrocompostos", cat: "n", grupo: "–NO₂", prioridade: null, sufixo: "—", prefixo: "nitro-", def: "Grupo nitro ligado ao carbono. O N tem quatro ligações e carga formal +; um dos O tem carga −." },
  sulfonamida: { nome: "Sulfonamida", plural: "Sulfonamidas", cat: "s", grupo: "–SO₂–N", prioridade: 5, sufixo: "…sulfonamida", prefixo: "—", def: "Nitrogênio ligado ao enxofre de um grupo –SO₂–." },
  nhetero:     { nome: "Heterociclo nitrogenado", plural: "Heterociclos nitrogenados", cat: "n", grupo: "N no anel aromático", prioridade: null, sufixo: "—", prefixo: "—", def: "Nitrogênio que faz parte de um anel aromático." }
};
export const CATEGORIAS = {
  ox:  { nome: "Oxigenadas", frase: "Funções com oxigênio", funcoes: ["alcool", "fenol", "eter", "aldeido", "cetona", "acido", "ester", "enol"] },
  n:   { nome: "Nitrogenadas", frase: "Funções com nitrogênio", funcoes: ["amina", "amida", "nitrila", "nitro", "imina"] },
  s:   { nome: "Sulfuradas", frase: "Funções com enxofre", funcoes: ["tiol", "sulfeto", "dissulfeto", "sulfoxido", "sulfona", "sulfonico"] },
  mix: { nome: "Mistas", frase: "Duas ou mais funções na mesma molécula", funcoes: [] }
};

/* ---------- grafo ---------- */
export function preparar(m){
  const n = m.atomos.length, viz = Array.from({ length: n }, () => []);
  m.ligacoes.forEach((l, k) => { viz[l.a].push({ j: l.b, ordem: l.ordem, k }); viz[l.b].push({ j: l.a, ordem: l.ordem, k }); });
  const el = m.atomos.map(a => a.el), q = m.atomos.map(a => a.q || 0);
  const soma = viz.map(v => v.reduce((s, x) => s + x.ordem, 0));
  const hExp = viz.map((v, i) => el[i] === "H" ? 0 : v.filter(x => el[x.j] === "H").length);
  const hImp = soma.map((s, i) => hFaltando(el[i], q[i], s));
  const h = hExp.map((x, i) => x + hImp[i]);
  const pes = viz.map(v => v.filter(x => el[x.j] !== "H"));
  return { m, n, el, q, viz, pes, soma, hExp, hImp, h };
}
export function hFaltando(el, q, soma){
  if (el === "H") return 0;
  if (el === "S") return soma <= 2 ? 2 - soma : 0;
  const v = el === "N" && q > 0 ? 4 : el === "O" && q ? 2 + q : el === "C" && q ? 3 : el === "Br" ? 1 + q : VALENCIA[el]; // cargas em C e O+ e o Br só aparecem nos mecanismos das unidades
  return Math.max(0, v - soma);
}

/* Confere valências e coerência. Devolve [{nivel:"erro"|"aviso", atomos, texto, dica}]. */
export function verificar(m){
  const out = [], erro = (atomos, texto, dica) => out.push({ nivel: "erro", atomos, texto, dica }), aviso = (atomos, texto, dica) => out.push({ nivel: "aviso", atomos, texto, dica });
  if (!m.atomos.length) return out;
  const G = preparar(m);
  for (let i = 0; i < G.n; i++) {
    const e = G.el[i], s = G.soma[i];
    if (e === "H") {
      if (s > 1) erro([i], `Hidrogênio com ${s} ligações.`, "O hidrogênio tem só um elétron para compartilhar: faz uma única ligação simples.");
      else if (!s) erro([i], "Há um hidrogênio solto.", "Ligue o hidrogênio a um átomo ou apague-o. Os hidrogênios que faltam entram sozinhos.");
    } else if (e === "C" && s > 4) erro([i], `Carbono com ${s} ligações.`, "O carbono é tetravalente: a soma das ligações é sempre 4. Uma dupla vale 2 e uma tripla vale 3. Troque uma ligação múltipla por simples ou tire um vizinho.");
    else if (e === "N") {
      const max = G.q[i] > 0 ? 4 : 3;
      if (s > max) {
        const oxo = G.viz[i].filter(x => G.el[x.j] === "O").length >= 2;
        erro([i], `Nitrogênio com ${s} ligações.`, oxo ? "Para o –NO₂, use o botão “Nitro”: o N faz quatro ligações e fica com carga +, e um dos oxigênios fica com carga −." : "O nitrogênio neutro faz 3 ligações: três simples, uma dupla e uma simples, ou uma tripla.");
      }
    } else if (e === "O") {
      const max = G.q[i] < 0 ? 1 : 2;
      if (s > max) erro([i], `Oxigênio com ${s} ligações.`, G.q[i] < 0 ? "Este oxigênio tem carga − e faz só uma ligação." : "O oxigênio é bivalente: faz duas ligações simples ou uma dupla.");
    } else if (e === "S" && s > 2) {
      const duplasO = G.viz[i].filter(x => x.ordem === 2 && G.el[x.j] === "O").length;
      if (s > 6) erro([i], `Enxofre com ${s} ligações.`, "Mesmo com a camada expandida, o enxofre não passa de 6 ligações.");
      else if (s % 2 || s - 2 !== 2 * duplasO) erro([i], `Enxofre com ${s} ligações nesta combinação.`, "O enxofre faz 2 ligações (tióis e sulfetos). Ele só chega a 4 ou 6 quando tem oxigênio por ligação dupla: uma S=O nos sulfóxidos, duas nas sulfonas e nos ácidos sulfônicos.");
    }
    if (G.viz[i].some(x => x.ordem === 3 && !["C", "N"].includes(G.el[x.j])) && e === "C") erro([i], "Ligação tripla com um átomo que não a aceita.", "Aqui, a ligação tripla só existe entre C e C ou entre C e N.");
    if (e !== "C" && e !== "H" && G.q[i]) {
      const par = G.viz[i].some(x => G.q[x.j] === -G.q[i]);
      if (!par) erro([i], `${e === "N" ? "Nitrogênio" : "Oxigênio"} com carga formal sozinho.`, "A carga formal só aparece no grupo nitro. Refaça o grupo com o botão “Nitro”.");
    }
  }
  const p = pedacos(G);
  if (p.length > 1) erro(p.slice(1).flat(), `A estrutura está em ${p.length} pedaços separados.`, "Uma molécula é contínua: ligue os pedaços ou apague os átomos que sobraram.");
  if (!out.length) {
    if (!G.el.includes("C")) aviso([], "Não há carbono.", "Compostos orgânicos têm carbono na cadeia.");
    for (let i = 0; i < G.n; i++) {
      if (G.el[i] === "C") {
        const oh = G.pes[i].filter(x => G.el[x.j] === "O" && x.ordem === 1 && G.h[x.j]);
        if (oh.length >= 2 && !G.pes[i].some(x => x.ordem === 2)) aviso([i, ...oh.map(x => x.j)], "Duas hidroxilas no mesmo carbono.", "A valência está certa, mas estruturas assim costumam perder água e virar aldeído ou cetona.");
      }
      if (G.el[i] === "O" && G.pes[i].some(x => G.el[x.j] === "O" && x.j > i)) aviso([i], "Ligação O–O (peróxido).", "É possível, mas os peróxidos são instáveis e não fazem parte das funções estudadas aqui.");
    }
  }
  return out;
}
export function pedacos(G){
  const vis = new Set(), out = [];
  for (let i = 0; i < G.n; i++) if (!vis.has(i)) {
    const f = [i], c = []; vis.add(i);
    while (f.length) { const a = f.pop(); c.push(a); G.viz[a].forEach(x => { if (!vis.has(x.j)) { vis.add(x.j); f.push(x.j); } }); }
    out.push(c);
  }
  return out.sort((a, b) => b.length - a.length);
}

const SUB = "₀₁₂₃₄₅₆₇₈₉", sub = n => n === 1 ? "" : String(n).split("").map(d => SUB[d]).join("");
export function contagem(m){
  const G = preparar(m), c = {};
  G.el.forEach((e, i) => { c[e] = (c[e] || 0) + 1; if (G.hImp[i]) c.H = (c.H || 0) + G.hImp[i]; });
  return c;
}
/* Ordem de Hill: C, H e depois ordem alfabética. */
export function formula(m){
  const c = contagem(m), ord = c.C ? ["C", "H", ...Object.keys(c).filter(e => e !== "C" && e !== "H").sort()] : Object.keys(c).sort();
  return ord.filter(e => c[e]).map(e => e + sub(c[e])).join("");
}
const MASSA = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, S: 32.06 };
export const massaMolar = m => Object.entries(contagem(m)).reduce((s, [e, n]) => s + MASSA[e] * n, 0);

/* Menor anel que passa por cada ligação, sem repetição. */
export function aneis(G){
  const out = new Map();
  G.m.ligacoes.forEach(l => {
    const ant = new Map([[l.a, -1]]), f = [l.a];
    while (f.length && !ant.has(l.b)) { const x = f.shift(); G.viz[x].forEach(v => { if (!ant.has(v.j) && !(x === l.a && v.j === l.b)) { ant.set(v.j, x); f.push(v.j); } }); }
    if (!ant.has(l.b)) return;
    const c = []; for (let x = l.b; x !== -1; x = ant.get(x)) c.push(x);
    out.set([...c].sort((a, b) => a - b).join(), c);
  });
  return [...out.values()];
}
/* Anéis aromáticos: 6 átomos com ligações alternadas, ou 5 com um O, N ou S que cede o par de elétrons. */
export function aromaticos(G, an = aneis(G)){
  const cand = an.filter(c => (c.length === 6 || c.length === 5) && c.every(i => ["C", "N", "O", "S"].includes(G.el[i])));
  let ok = new Set();
  for (let volta = 0; volta < 3; volta++) cand.forEach(c => {
    const dentro = i => G.viz[i].some(x => x.ordem === 2 && (c.includes(x.j) || [...ok].some(d => d.includes(i) && d.includes(x.j))));
    const sem = c.filter(i => !dentro(i));
    if (c.length === 6 ? !sem.length : sem.length === 1 && G.el[sem[0]] !== "C" && !G.viz[sem[0]].some(x => x.ordem > 1)) ok.add(c);
  });
  return [...ok];
}

/* ---------- funções orgânicas ---------- */
/* Devolve [{f, atomos, centro, classe?}]. Cada heteroátomo entra em uma função só (o ácido não conta também como álcool). */
export function funcoes(m, G = preparar(m)){
  const out = [], usado = new Set(), an = aneis(G), ar = aromaticos(G, an), arom = new Set(ar.flat());
  const el = G.el, P = G.pes, usa = (...l) => l.forEach(i => usado.add(i));
  const add = (f, atomos, centro, extra) => { out.push({ f, atomos, centro, ...extra }); usa(...atomos.filter(i => el[i] !== "C")); };
  const oxo = i => P[i].filter(x => el[x.j] === "O" && x.ordem === 2).map(x => x.j);
  const simples = (i, e) => P[i].filter(x => el[x.j] === e && x.ordem === 1).map(x => x.j);
  const carbs = i => P[i].filter(x => el[x.j] === "C").map(x => x.j);
  const acila = i => el[i] === "C" && oxo(i).length === 1;
  const ord = ["Primário", "Secundário", "Terciário"], ordA = ["Primária", "Secundária", "Terciária"];

  // enxofre oxidado
  for (let i = 0; i < G.n; i++) if (el[i] === "S") {
    const o = oxo(i), c = carbs(i), oh = simples(i, "O").filter(j => G.h[j]), nn = simples(i, "N");
    if (o.length === 2 && c.length === 1 && oh.length === 1) add("sulfonico", [i, ...o, oh[0]], i);
    else if (o.length === 2 && c.length === 1 && nn.length === 1) add("sulfonamida", [i, ...o, nn[0]], i);
    else if (o.length === 2 && c.length === 2) add("sulfona", [i, ...o], i);
    else if (o.length === 1 && c.length === 2) add("sulfoxido", [i, ...o], i);
  }
  // nitro
  for (let i = 0; i < G.n; i++) if (el[i] === "N" && G.q[i] > 0) {
    const o = P[i].filter(x => el[x.j] === "O").map(x => x.j);
    if (o.length === 2 && carbs(i).length === 1) add("nitro", [i, ...o], i);
  }
  // carbonilas
  for (let i = 0; i < G.n; i++) if (acila(i) && !usado.has(oxo(i)[0])) {
    const o = oxo(i)[0], os = simples(i, "O"), ns = simples(i, "N"), het = os.length + ns.length + simples(i, "S").length;
    if (het > 1) { out.push({ f: null, atomos: [i, o, ...os, ...ns], centro: i, texto: "derivado do ácido carbônico" }); usa(o, ...os, ...ns); continue; }
    if (os.length === 1) {
      const x = os[0], outro = P[x].find(y => y.j !== i);
      if (!outro) { if (G.h[x]) add("acido", [i, o, x], i); continue; }
      if (usado.has(x)) continue;
      if (acila(outro.j)) add("anidrido", [i, o, x, outro.j, oxo(outro.j)[0]], x);
      else if (el[outro.j] === "C") add("ester", [i, o, x], i, { alcoxi: outro.j });
    } else if (ns.length === 1) {
      if (arom.has(i) && arom.has(ns[0])) continue;
      add("amida", [i, o, ns[0]], i, { classe: carbs(ns[0]).length === 1 ? "Primária" : carbs(ns[0]).length === 2 ? "Secundária" : "Terciária" });
    } else if (!het) {
      if (carbs(i).length === 2) add("cetona", [i, o], i);
      else if (G.h[i]) add("aldeido", [i, o], i);
    }
  }
  // demais
  for (let i = 0; i < G.n; i++) {
    if (usado.has(i)) continue;
    const c = carbs(i), viz1 = P[i][0];
    if (el[i] === "O") {
      if (P[i].length === 1 && c.length === 1 && G.h[i]) {
        const k = c[0];
        if (arom.has(k)) add("fenol", [k, i], k);
        else if (P[k].some(x => x.ordem === 2 && el[x.j] === "C")) add("enol", [k, P[k].find(x => x.ordem === 2).j, i], k);
        else if (!P[k].some(x => x.ordem > 1)) add("alcool", [k, i], k, { classe: ord[Math.max(0, carbs(k).length - 1)] });
      } else if (c.length === 2 && !arom.has(i)) add("eter", [c[0], i, c[1]], i);
    } else if (el[i] === "S" && G.soma[i] <= 2) {
      if (c.length === 1 && G.h[i]) add("tiol", [c[0], i], c[0]);
      else if (c.length === 2 && !arom.has(i)) add("sulfeto", [c[0], i, c[1]], i);
      else if (c.length === 1 && P[i].length === 2) { const s2 = P[i].find(x => el[x.j] === "S"); if (s2 && carbs(s2.j).length === 1 && P[s2.j].length === 2) add("dissulfeto", [c[0], i, s2.j, carbs(s2.j)[0]], i); }
    } else if (el[i] === "N") {
      if (viz1 && P[i].some(x => x.ordem === 3 && el[x.j] === "C")) add("nitrila", [P[i].find(x => x.ordem === 3).j, i], P[i].find(x => x.ordem === 3).j);
      else if (arom.has(i)) add("nhetero", [i], i);
      else if (P[i].some(x => x.ordem === 2 && el[x.j] === "C") && c.length === P[i].length) add("imina", [P[i].find(x => x.ordem === 2).j, i], i);
      else if (c.length && c.length === P[i].length && !P[i].some(x => x.ordem > 1)) add("amina", [i, ...c], i, { classe: ordA[c.length - 1] });
    }
  }
  for (let i = 0; i < G.n; i++) if (el[i] !== "C" && el[i] !== "H" && !usado.has(i)) { out.push({ f: null, atomos: [i], centro: i, texto: "grupo fora das funções estudadas aqui" }); usado.add(i); }
  return out;
}
/* Categoria pela(s) função(ões): duas ou mais funções diferentes = mista. */
export function categoria(fs){
  const ids = [...new Set(fs.map(x => x.f).filter(Boolean))];
  return !ids.length ? null : ids.length > 1 ? "mix" : FUNCOES[ids[0]].cat;
}
export const funcaoPrincipal = fs => fs.filter(x => x.f && FUNCOES[x.f].prioridade).sort((a, b) => FUNCOES[a.f].prioridade - FUNCOES[b.f].prioridade)[0] || null;

/* ---------- classificação da cadeia (livros do ensino médio) ---------- */
export function cadeia(m){
  const G = preparar(m), an = aneis(G), ar = aromaticos(G, an), noAnel = new Set(an.flat());
  const C = i => G.el[i] === "C";
  const esq = new Set(); // carbonos e heteroátomos entre carbonos
  for (let i = 0; i < G.n; i++) if (C(i) || (G.el[i] !== "H" && G.pes[i].filter(x => C(x.j) || (G.el[x.j] === G.el[i] && G.el[i] === "S")).length >= 2)) esq.add(i);
  const fora = [...esq].filter(i => !noAnel.has(i));
  const t = [];
  t.push(!an.length ? "aberta" : fora.length ? "mista (anel e parte aberta)" : "fechada");
  if (!an.length) t.push([...esq].some(i => G.pes[i].filter(x => esq.has(x.j)).length > 2) ? "ramificada" : "normal");
  if (ar.length) t.push("aromática");
  else t.push(m.ligacoes.some(l => l.ordem > 1 && C(l.a) && C(l.b)) ? "insaturada" : "saturada");
  t.push([...esq].some(i => !C(i)) ? "heterogênea" : "homogênea");
  return t;
}

/* Dados de um átomo, para a janela explicativa. */
export function sobreAtomo(m, i){
  const G = preparar(m), e = G.el[i], duplas = G.viz[i].filter(x => x.ordem === 2).length, tripla = G.viz[i].some(x => x.ordem === 3);
  const fs = funcoes(m, G).filter(f => f.atomos.includes(i)), ar = aromaticos(G).some(c => c.includes(i));
  const d = { el: e, nome: NOME_EL[e], h: G.h[i], ligacoes: G.viz[i].length + G.hImp[i], carga: G.q[i], funcoes: fs, aromatico: ar };
  if (e === "C") {
    const nc = G.pes[i].filter(x => G.el[x.j] === "C").length;
    d.classe = ["sem outro carbono ligado", "primário", "secundário", "terciário", "quaternário"][nc];
    d.hibridacao = tripla || duplas === 2 ? "sp" : duplas ? "sp²" : "sp³";
    d.geometria = { sp: "linear, cerca de 180°", "sp²": "trigonal plana, cerca de 120°", "sp³": "tetraédrica, cerca de 109,5°" }[d.hibridacao];
  }
  return d;
}

/* Carbonos quirais e duplas com isomeria geométrica (para avisar que o nome não traz R/S nem E/Z). */
export function estereo(m){
  const G = preparar(m), noAnel = aneis(G);
  let r = G.el.map((e, i) => `${e}${G.h[i]}${G.q[i]}`);
  const norm = l => { const u = [...new Set(l)].sort(); return l.map(x => u.indexOf(x)); };
  let c = norm(r);
  for (let k = 0; k < G.n; k++) c = norm(c.map((x, i) => x + "|" + G.viz[i].map(v => v.ordem + ":" + c[v.j]).sort().join()));
  const quirais = [], duplas = [];
  for (let i = 0; i < G.n; i++) if (G.el[i] === "C" && G.pes[i].length >= 3 && G.h[i] <= 1 && !G.pes[i].some(x => x.ordem > 1))
    if (new Set(G.pes[i].map(x => c[x.j])).size === G.pes[i].length) quirais.push(i);
  m.ligacoes.forEach((l, k) => {
    if (l.ordem !== 2 || noAnel.some(a => a.length < 8 && a.includes(l.a) && a.includes(l.b))) return;
    const dif = (a, b) => { const v = G.pes[a].filter(x => x.j !== b).map(x => c[x.j]); return (G.el[a] === "C" && v.length === 1 && G.h[a] === 1) || (v.length === 2 && v[0] !== v[1]) || (G.el[a] === "N" && v.length === 1); };
    if (dif(l.a, l.b) && dif(l.b, l.a)) duplas.push(k);
  });
  return { quirais, duplas };
}
export { plural };
