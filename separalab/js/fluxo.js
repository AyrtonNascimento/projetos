/* SeparaLab 360° · motor de frações do SeparaFlow (seção 46)
   Uma fração é um mapa { substância: massa em g }. Cada bloco aplica um método a uma fração e devolve as frações de saída,
   ou recusa explicando por quê. Regras a partir das propriedades cadastradas em materiais.js (sem tabela de "respostas"). */
import { SUBST, MAT } from "./materiais.js?v=20261226r";

const POLAR = ["agua", "etanol", "acetona", "plasma"], APOLAR = ["oleo", "hexano"];
const CLASSE = { agua: "aquoso", plasma: "aquoso", etanol: "anfifilico", acetona: "anfifilico", hexano: "apolar", oleo: "apolar" };
const SUBLIMA = ["iodo", "naftaleno"];
const EPS = 1e-6;
export const nome = id => SUBST[id] ? SUBST[id].nome : id;
const d = id => SUBST[id].d ?? 0.5;                       /* tamanho de grão em mm (cristais de soluto ≈ 0,5 mm) */
const rhoS = id => (SUBST[id].rho && (SUBST[id].rho.s ?? SUBST[id].rho.l)) || 1;
const volatil = id => SUBST[id].tipo === "solvente" && SUBST[id].te != null;
function solub25(id){ const t = SUBST[id].sol; if (!t) return Infinity; for (let i = 1; i < t.length; i++) if (t[i][0] >= 25) { const [a, b] = [t[i - 1], t[i]]; return a[1] + (b[1] - a[1]) * (25 - a[0]) / (b[0] - a[0]); } return t[t.length - 1][1]; }

/* receita de materiais → fração de substâncias */
export function fracaoDe(itens){
  const s = {};
  for (const { mat, massa } of itens) { const m = MAT[mat]; if (!m) continue; for (const [id, f] of m.subs) s[id] = (s[id] || 0) + massa * f; }
  return s;
}
const limpa = s => Object.fromEntries(Object.entries(s).filter(([, m]) => m > EPS));
const total = s => Object.values(s).reduce((a, b) => a + b, 0);
const soma = (...ls) => { const r = {}; for (const s of ls) for (const [k, v] of Object.entries(s)) r[k] = (r[k] || 0) + v; return limpa(r); };

/* estado de cada substância na fração (temperatura ambiente, 25 °C, 1 atm) */
export function analisar(s){
  s = limpa(s);
  const ids = Object.keys(s), liq = ids.filter(id => SUBST[id].tipo === "solvente");
  const classes = new Set(liq.map(id => CLASSE[id]));
  const dis = {}, sol = {}, gas = {}, disp = {};
  for (const id of ids) {
    const t = SUBST[id].tipo, m = s[id];
    if (t === "soluto") {
      let lim = 0;
      if ((SUBST[id].em || []).some(c => classes.has(c))) lim = SUBST[id].sol ? solub25(id) * (s.agua || s.plasma || 0) / 100 : Infinity;
      if (lim > 0) dis[id] = Math.min(m, lim); if (m - (dis[id] || 0) > EPS) sol[id] = m - (dis[id] || 0);
    } else if (t === "insoluvel") sol[id] = m;
    else if (t === "gas") gas[id] = m;
    else if (t === "dispersao") disp[id] = m;
  }
  const polar = liq.filter(id => POLAR.includes(id)), apolar = liq.filter(id => APOLAR.includes(id));
  const mL = liq.reduce((a, id) => a + s[id], 0);
  const rhoL = mL ? mL / liq.reduce((a, id) => a + s[id] / SUBST[id].rho.l, 0) : 0;
  return { s, ids, liq, polar, apolar, dis, sol, gas, disp, rhoL, seco: !liq.length && !Object.keys(gas).length && !Object.keys(disp).length };
}
const so = (obj, f) => Object.fromEntries(Object.entries(obj).filter(([id]) => f(id)));
const nao = r => ({ ok: false, motivo: r });
const sai = (saidas, extra = {}) => ({ ok: true, saidas: saidas.filter(x => total(x.s) > EPS).map(x => ({ ...x, s: limpa(x.s) })), perdas: (extra.perdas || []).filter(x => total(x.s) > EPS), nota: extra.nota || "" });
const listaNomes = ids => ids.map(nome).join(", ");
/* o que acompanha o líquido: solvente(s), dissolvidos, dispersões */
const parteLiquida = (A, f = () => true) => soma(so(A.s, id => A.liq.includes(id) && f(id)), so(A.dis, () => true), A.disp);

function solidoLiquido(A, criterio, nomeRetido, motivoSem){
  if (!A.liq.length) return nao("Não há líquido nesta fração: este método separa um sólido de um líquido.");
  const ret = so(A.sol, criterio);
  if (!Object.keys(ret).length) return nao(motivoSem);
  const resto = so(A.sol, id => !criterio(id));
  return sai([{ s: soma(parteLiquida(A), resto), rot: Object.keys(resto).length ? "Líquido (com o que flutua ou atravessa)" : "Líquido" }, { s: ret, rot: nomeRetido }]);
}
function decantaSL(A){
  return solidoLiquido(A, id => rhoS(id) > A.rhoL && d(id) >= 0.01, "Sólido depositado no fundo",
    Object.keys(A.sol).length ? "O sólido desta fração não afunda em tempo útil (é menos denso que o líquido ou fino demais, como a argila). Tente filtração, centrifugação ou flotação." : "Não há sólido não dissolvido nesta fração. O que está dissolvido não decanta.");
}
function decantaLL(A){
  if (!(A.polar.length && A.apolar.length)) return nao(A.liq.length >= 2 ? "Os líquidos desta fração são miscíveis (formam uma fase só): o funil de separação não os separa. Use destilação fracionada." : "Não há dois líquidos imiscíveis nesta fração.");
  const disPol = so(A.dis, id => (SUBST[id].em || []).includes("aquoso")), disApo = so(A.dis, id => !(SUBST[id].em || []).includes("aquoso"));
  const pol = soma(so(A.s, id => A.polar.includes(id)), disPol), apo = soma(so(A.s, id => A.apolar.includes(id)), disApo);
  const rP = A.polar.reduce((a, id) => a + SUBST[id].rho.l, 0) / A.polar.length, rA = A.apolar.reduce((a, id) => a + SUBST[id].rho.l, 0) / A.apolar.length;
  const solidos = soma(A.sol, A.disp), temSol = total(solidos) > EPS;
  const baixo = rP > rA ? "pol" : "apo";
  const out = [{ s: baixo === "pol" ? soma(pol, solidos) : pol, rot: `Camada ${rP > rA ? "de baixo" : "de cima"} (aquosa)` }, { s: baixo === "apo" ? soma(apo, solidos) : apo, rot: `Camada ${rA > rP ? "de baixo" : "de cima"} (apolar)` }];
  return sai(out, { nota: temSol ? "O sólido que estava no funil saiu junto com a camada de baixo; ele ainda precisa ser separado." : "" });
}
function evaporar(A, exigeSoluto){
  const V = A.liq.filter(volatil);
  if (!V.length) return nao(A.liq.length ? "O líquido desta fração não evapora com facilidade (o óleo, por exemplo, se decompõe antes de ferver)." : "Não há líquido para evaporar nesta fração.");
  if (exigeSoluto && !Object.keys(A.dis).length) return nao("Não há sólido dissolvido para cristalizar nesta fração.");
  const res = soma(so(A.s, id => !V.includes(id)));
  if (!Object.keys(res).length) return nao("Só há líquido volátil nesta fração: evaporar faria tudo sumir no ar, sem separar nada.");
  return sai([{ s: res, rot: Object.keys(A.dis).length ? "Sólido que fica no recipiente (cristais)" : "Resíduo que fica no recipiente" }], { perdas: [{ s: so(A.s, id => V.includes(id)), rot: `Vapor de ${listaNomes(V)} (perdido para o ar)` }] });
}
function destilar(A, fracionada){
  const V = A.liq.filter(volatil);
  if (!V.length) return nao(A.liq.length ? "Nenhum líquido desta fração ferve sem se decompor." : "Não há líquido nesta fração para destilar.");
  const res = soma(so(A.s, id => !V.includes(id)));
  const vPol = V.filter(id => POLAR.includes(id)), vApo = V.filter(id => APOLAR.includes(id));
  if (vPol.length && vApo.length) {
    if (!Object.keys(res).length) return nao("Os dois líquidos são imiscíveis: eles destilam juntos (heteroazeótropo) e o destilado volta a formar duas camadas. Use o funil de separação.");
    return sai([{ s: so(A.s, id => V.includes(id)), rot: "Destilado (dois líquidos imiscíveis que destilam juntos)" }, { s: res, rot: "Resíduo no balão" }], { nota: "Líquidos imiscíveis destilam juntos (heteroazeótropo) e se separam em duas camadas no frasco coletor." });
  }
  if (V.length === 1) {
    if (!Object.keys(res).length) return nao("Esta fração já é um líquido só: não há o que destilar.");
    return sai([{ s: so(A.s, id => V.includes(id)), rot: `Destilado: ${nome(V[0])}` }, { s: res, rot: "Resíduo no balão" }]);
  }
  /* dois ou mais líquidos miscíveis voláteis */
  if (!fracionada) {
    if (!Object.keys(res).length) return nao("Na destilação simples, líquidos miscíveis de pontos de ebulição próximos saem juntos no destilado. Use a destilação fracionada (coluna).");
    return sai([{ s: so(A.s, id => V.includes(id)), rot: "Destilado ainda misturado (líquidos miscíveis)" }, { s: res, rot: "Resíduo no balão" }], { nota: "O destilado ainda é uma mistura: para separar líquidos miscíveis, use a destilação fracionada." });
  }
  const ord = [...V].sort((a, b) => SUBST[a].te - SUBST[b].te), saidas = [], resto = { ...A.s };
  let nota = "";
  for (const id of ord) {
    const f = { [id]: resto[id] }; resto[id] = 0;
    if (id === "etanol" && resto.agua > EPS) { const w = Math.min(resto.agua, f.etanol * 0.044 / 0.956); f.agua = w; resto.agua -= w; nota = "Água e etanol formam um azeótropo: a destilação fracionada para em cerca de 95,6% de etanol em massa (álcool 96 °GL)."; }
    saidas.push({ s: f, rot: `Fração a ${SUBST[id].te} °C: ${nome(id)}${f.agua ? " (azeótropo, ~95,6%)" : ""}` });
  }
  if (Object.keys(res).length) saidas.push({ s: res, rot: "Resíduo no balão" });
  return sai(saidas, { nota });
}
function centrifugar(A, soSangue){
  if (soSangue && !A.disp.hemacias) return nao("Esta variação é para amostras de sangue.");
  if (!A.liq.length) return nao("A centrifugação usa tubos com líquido; nesta fração não há líquido.");
  const fundo = soma(A.sol, so(A.disp, id => id === "hemacias")), meio = so(A.disp, id => id === "leucocitos"), nata = so(A.disp, id => id === "gordura");
  const sobra = so(A.disp, id => !["hemacias", "leucocitos", "gordura"].includes(id));
  const imisc = A.polar.length && A.apolar.length;
  const liqA = soma(so(A.s, id => A.polar.includes(id)), A.dis, sobra), liqB = so(A.s, id => A.apolar.includes(id));
  if (!total(fundo) && !total(meio) && !total(nata) && !imisc) return nao(Object.keys(A.dis).length ? "O que está dissolvido não se separa na centrífuga: a solução é homogênea." : "Não há partículas suspensas nem líquidos imiscíveis para separar nesta fração.");
  const sangue = !!A.disp.hemacias;
  const out = [];
  if (imisc) { out.push({ s: liqB, rot: "Camada apolar (em cima)" }); out.push({ s: liqA, rot: "Camada aquosa" }); }
  else out.push({ s: soma(liqA, liqB), rot: sangue ? "Plasma (em cima, amarelado)" : "Líquido sobrenadante" });
  if (total(nata)) out.unshift({ s: nata, rot: "Nata (gordura, em cima)" });
  if (total(meio)) out.push({ s: meio, rot: "Camada leucocitária (fina, no meio)" });
  if (total(fundo)) out.push({ s: fundo, rot: sangue ? "Hemácias (no fundo)" : "Sedimento compactado no fundo" });
  return sai(out);
}
const seco = (A, f) => A.seco ? f() : nao(A.liq.length ? "Este método é feito com sólidos secos; nesta fração há líquido. Separe o líquido antes." : "Este método não se aplica a gases.");
const doisGrupos = (A, crit, rA, rB, motivo) => { const a = so(A.sol, crit), b = so(A.sol, id => !crit(id)); return Object.keys(a).length && Object.keys(b).length ? sai([{ s: a, rot: rA }, { s: b, rot: rB }]) : nao(motivo); };
const soluveisAgua = A => Object.keys(A.sol).filter(id => SUBST[id].tipo === "soluto" && (SUBST[id].em || []).includes("aquoso"));

/* regras + campos do bloco (seção 46) */
export const REGRAS = {
  catacao: { entrada: "Sólidos secos, com pedaços grandes e visíveis", saida: "Cada tipo de pedaço grande separado", cond: "Manual, com boa iluminação", residuo: "Nenhum",
    f: A => seco(A, () => { const big = Object.keys(A.sol).filter(id => d(id) >= 4); if (!big.length) return nao("Não há pedaços grandes o bastante para catar com a mão ou a pinça (grãos finos, como areia, não dão)."); if (Object.keys(A.sol).length < 2) return nao("Esta fração já tem um só tipo de sólido."); const rest = so(A.sol, id => !big.includes(id)); return sai([...big.map(id => ({ s: { [id]: A.sol[id] }, rot: `Catado: ${nome(id)}` })), { s: rest, rot: "O que sobrou" }]); }) },
  peneiracao: { entrada: "Sólidos secos com grãos de tamanhos diferentes", saida: "Grãos maiores (ficam na peneira) e menores (passam)", cond: "Peneira com malha entre os dois tamanhos", residuo: "Nenhum",
    f: A => seco(A, () => doisGrupos(A, id => d(id) >= 1, "Ficou na peneira (grãos maiores)", "Passou pela peneira (grãos menores)", "Os grãos desta fração têm tamanhos parecidos: a peneira não os separa.")) },
  ventilacao: { entrada: "Sólidos secos, um deles muito leve", saida: "Parte leve (levada pelo vento) e parte pesada", cond: "Corrente de ar", residuo: "Poeira",
    f: A => seco(A, () => doisGrupos(A, id => rhoS(id) < 0.6, "Levado pela corrente de ar (leve)", "Ficou (mais pesado)", "Nenhum sólido desta fração é leve o bastante para ser levado pelo ar sem levar os outros.")) },
  levigacao: { entrada: "Sólidos secos com densidades muito diferentes", saida: "Sólido denso (fica) e sólido leve (arrastado pela água)", cond: "Corrente de água; a água é recolhida", residuo: "Água barrenta (deve ser decantada antes de voltar ao ambiente)",
    f: A => seco(A, () => { const sw = soluveisAgua(A), r = doisGrupos({ ...A, sol: so(A.sol, id => !sw.includes(id)) }, id => rhoS(id) >= 5, "Ficou no fundo (mais denso)", "Arrastado pela água (menos denso)", "Os sólidos desta fração têm densidades parecidas: a água arrastaria todos."); if (r.ok && sw.length) { r.perdas.push({ s: so(A.sol, id => sw.includes(id)), rot: `${listaNomes(sw)} dissolvido na água de lavagem (perdido)` }); r.nota = "O sólido solúvel se dissolveu na água da levigação."; } return r; }) },
  "separacao-magnetica": { entrada: "Mistura com um material atraído por ímã (ferro, níquel, cobalto)", saida: "Material magnético e o restante", cond: "Ímã envolto em plástico ou papel", residuo: "Nenhum",
    f: A => { if (!Object.keys(A.sol).length) return nao("Não há sólido nesta fração."); const mg = so(A.sol, id => SUBST[id].magnetico); if (!Object.keys(mg).length) return nao("Nenhum material desta fração é atraído pelo ímã."); const resto = soma(so(A.s, id => !SUBST[id].magnetico)); if (!Object.keys(resto).length) return nao("Esta fração já é só o material magnético."); return sai([{ s: mg, rot: "Preso ao ímã" }, { s: resto, rot: "O que não foi atraído" }]); } },
  "flotacao-densidade": { entrada: "Sólidos secos, uns mais e outros menos densos que a água", saida: "O que flutua e o que afunda", cond: "Adicionar água, separar e secar", residuo: "Água de lavagem",
    f: A => seco(A, () => { const sw = soluveisAgua(A), r = doisGrupos({ ...A, sol: so(A.sol, id => !sw.includes(id)) }, id => rhoS(id) < 1, "Flutuou na água (menos denso)", "Afundou (mais denso)", "Todos os sólidos desta fração afundam (ou todos flutuam) na água."); if (r.ok && sw.length) { r.perdas.push({ s: so(A.sol, id => sw.includes(id)), rot: `${listaNomes(sw)} dissolvido na água (perdido)` }); r.nota = "O sólido solúvel se dissolveu na água."; } return r; }) },
  "dissolucao-fracionada": { entrada: "Sólidos secos, um solúvel em água e outro não", saida: "Mistura em que só o solúvel se dissolveu (segue para filtração)", cond: "Adicionar água e agitar", residuo: "Nenhum (a água fica na solução)",
    f: A => seco(A, () => { const sw = soluveisAgua(A); if (!sw.length) return nao("Nenhum sólido desta fração se dissolve em água."); const ins = so(A.sol, id => !sw.includes(id)); if (!Object.keys(ins).length) return nao("Todos os sólidos desta fração são solúveis: a água dissolveria todos juntos."); const msw = sw.reduce((a, id) => a + A.sol[id], 0), agua = Math.max(50, Math.ceil(msw * 4 / 10) * 10); return sai([{ s: soma({ agua }, A.sol), rot: `Água adicionada (${agua} g): ${listaNomes(sw)} dissolveu, ${listaNomes(Object.keys(ins))} não`, preparo: true }], { nota: "A dissolução só prepara a separação: agora o sólido insolúvel pode ser retirado (filtração ou decantação) e o solúvel recuperado da solução." }); }) },
  "sedimentacao-fracionada": { entrada: "Líquido com sólidos de tamanhos diferentes", saida: "Sólido grosso (deposita antes) e líquido com o sólido fino", cond: "Agitar e esperar alguns segundos", residuo: "Nenhum",
    f: A => { if (!A.liq.length) return nao("Não há líquido nesta fração."); const g = so(A.sol, id => d(id) >= 0.05 && rhoS(id) > A.rhoL), f2 = so(A.sol, id => !(d(id) >= 0.05 && rhoS(id) > A.rhoL)); if (!Object.keys(g).length || !Object.keys(f2).length) return nao("Não há dois sólidos que se depositem em tempos bem diferentes."); return sai([{ s: soma(parteLiquida(A), f2), rot: "Líquido com o sólido fino ainda em suspensão" }, { s: g, rot: "Sólido grosso depositado" }]); } },
  decantacao: { entrada: "Sólido que afunda em um líquido, ou dois líquidos imiscíveis", saida: "As porções separadas pela densidade", cond: "Repouso", residuo: "Um pouco de líquido fica com o sólido",
    f: A => (A.polar.length && A.apolar.length) ? decantaLL(A) : decantaSL(A) },
  "decantacao-sl": { entrada: "Líquido com sólido mais denso que se deposita", saida: "Líquido (vertido) e sólido no fundo", cond: "Repouso e inclinação cuidadosa", residuo: "Um pouco de líquido fica com o sólido", f: decantaSL },
  sifonacao: { entrada: "Líquido com sólido depositado", saida: "Líquido retirado pelo sifão e sólido no fundo", cond: "Mangueira com a saída abaixo do recipiente", residuo: "Nenhum", f: decantaSL },
  "decantacao-ll": { entrada: "Dois líquidos imiscíveis", saida: "Camada de baixo e camada de cima", cond: "Funil de separação, tampa aberta ao escoar", residuo: "Interface (pequena mistura)", f: decantaLL },
  filtracao: { entrada: "Líquido com sólido não dissolvido", saida: "Filtrado e sólido retido no papel", cond: "Papel com poros menores que as partículas", residuo: "Papel de filtro usado",
    f: A => solidoLiquido(A, id => d(id) >= 0.01, "Retido no papel de filtro", Object.keys(A.sol).length ? "As partículas são finas demais (argila, ~2 µm): atravessam e entopem o papel. Use centrifugação." : "Não há sólido não dissolvido: o que está dissolvido atravessa o filtro.") },
  "filtracao-vacuo": { entrada: "Líquido com sólido não dissolvido (filtração lenta)", saida: "Filtrado e sólido retido", cond: "Kitassato, funil de Büchner, trompa ou bomba de vácuo", residuo: "Papel de filtro usado",
    f: A => REGRAS.filtracao.f(A) },
  centrifugacao: { entrada: "Líquido com partículas finas em suspensão ou emulsão", saida: "Sedimento compactado e líquido (ou camadas)", cond: "Tubos equilibrados, tampa fechada", residuo: "Nenhum", f: A => centrifugar(A, false) },
  "centrifugacao-sangue": { entrada: "Sangue com anticoagulante", saida: "Plasma, camada leucocitária e hemácias", cond: "Centrífuga de laboratório clínico, EPI, descarte de risco biológico", residuo: "Material de risco biológico", f: A => centrifugar(A, true) },
  evaporacao: { entrada: "Solução de um sólido em líquido volátil", saida: "Sólido no recipiente (o líquido vai para o ar)", cond: "Calor ou sol e ventilação", residuo: "O solvente é perdido", f: A => evaporar(A, false) },
  "evaporacao-solvente": { entrada: "Solução de um sólido", saida: "Cristais bem formados", cond: "Evaporação lenta, sem ferver", residuo: "O solvente é perdido", f: A => evaporar(A, true) },
  "cristalizacao-fracionada": { entrada: "Solução com dois ou mais sólidos dissolvidos", saida: "Cada sólido cristaliza em um momento", cond: "Concentrar e resfriar aos poucos", residuo: "Água-mãe com um pouco de cada sólido",
    f: A => { const ds = Object.keys(A.dis); if (ds.length < 2) return nao("A cristalização fracionada separa dois ou mais sólidos dissolvidos; aqui não há."); const V = A.liq.filter(volatil); return sai(ds.map(id => ({ s: { [id]: A.dis[id] * 0.9 }, rot: `Cristais de ${nome(id)}` })), { perdas: [{ s: soma(so(A.s, id => V.includes(id)), Object.fromEntries(ds.map(id => [id, A.dis[id] * 0.1]))), rot: "Água-mãe (solvente com um resto de cada sólido)" }], nota: "Na prática, cada colheita de cristais leva um pouco do outro sólido; costuma-se recristalizar." }); } },
  "destilacao-simples": { entrada: "Solução de sólido em líquido, ou líquidos com pontos de ebulição muito diferentes", saida: "Destilado (líquido) e resíduo no balão", cond: "Balão até 2/3, pedras de ebulição, água no condensador de baixo para cima", residuo: "Resíduo no balão", f: A => destilar(A, false) },
  "destilacao-fracionada": { entrada: "Líquidos miscíveis com pontos de ebulição diferentes", saida: "Uma fração para cada faixa de temperatura", cond: "Coluna de fracionamento, aquecimento lento", residuo: "Resíduo no balão", f: A => destilar(A, true) },
  "liquefacao-fracionada": { entrada: "Mistura de gases (ar)", saida: "Cada gás liquefeito separado", cond: "Purificar, comprimir, resfriar até ~−200 °C e destilar", residuo: "CO₂ e vapor d'água retirados na purificação",
    f: A => { const g = Object.keys(A.gas); if (g.length < 2) return nao("Este método separa uma mistura de gases."); const liqf = g.filter(id => SUBST[id].te != null).sort((a, b) => SUBST[a].te - SUBST[b].te), pur = g.filter(id => SUBST[id].te == null); return sai(liqf.map(id => ({ s: { [id]: A.gas[id] }, rot: `${nome(id)} (ebulição ${SUBST[id].te} °C)` })), { perdas: pur.length ? [{ s: so(A.gas, id => pur.includes(id)), rot: `${listaNomes(pur)} retirado na purificação, antes do resfriamento` }] : [] }); } },
  "fusao-fracionada": { entrada: "Sólidos secos com temperaturas de fusão bem diferentes", saida: "O que derrete primeiro (escorre) e o que continua sólido", cond: "Aquecimento controlado", residuo: "Nenhum",
    f: A => seco(A, () => { if (A.sol.ferro && A.sol.enxofre) return nao("Aquecer ferro com enxofre provoca uma reação química (forma sulfeto de ferro, FeS): deixaria de ser uma separação física. Use o ímã."); const c = Object.keys(A.sol).filter(id => SUBST[id].tf != null && !SUBST[id].decompoe).sort((a, b) => SUBST[a].tf - SUBST[b].tf); if (Object.keys(A.sol).length < 2 || !c.length) return nao("Não há dois sólidos com temperaturas de fusão conhecidas e bem diferentes."); const lo = c[0], prox = Object.keys(A.sol).filter(id => id !== lo).map(id => SUBST[id].tf ?? 9999); if (SUBST[lo].tf > 400 || Math.min(...prox) - SUBST[lo].tf < 50) return nao("As temperaturas de fusão são altas demais ou próximas demais para uma separação segura."); return sai([{ s: { [lo]: A.sol[lo] }, rot: `Derreteu e escorreu: ${nome(lo)} (${SUBST[lo].tf} °C)` }, { s: so(A.sol, id => id !== lo), rot: "Continuou sólido" }]); }) },
  sublimacao: { entrada: "Sólidos secos, um que sublima", saida: "Sólido que sublimou (recolhido na superfície fria) e o restante", cond: "Aquecimento brando e superfície fria", residuo: "Nenhum",
    f: A => seco(A, () => { const sb = Object.keys(A.sol).filter(id => SUBLIMA.includes(id)); if (!sb.length) return nao("Nenhum sólido desta fração sublima com facilidade."); if (sb.length > 1) return nao("Os dois sólidos sublimam (iodo e naftalina): a sublimação não os separa."); const rest = so(A.sol, id => !sb.includes(id)); if (!Object.keys(rest).length) return nao("Esta fração já é só o sólido que sublima."); return sai([{ s: { [sb[0]]: A.sol[sb[0]] }, rot: `Recolhido na superfície fria: ${nome(sb[0])}` }, { s: rest, rot: "Ficou no fundo" }]); }) },
  "cromatografia-papel": { entrada: "Solução com pigmentos ou corantes", saida: "Manchas separadas no papel (análise)", cond: "Linha da amostra acima do nível do solvente, cuba tampada", residuo: "Papel e solvente usado",
    f: A => { const pig = Object.keys(A.dis).filter(id => id === "clorofila"); if (!pig.length) return nao(A.sol.clorofila ? "O pigmento está seco: dissolva-o antes em um solvente (etanol ou acetona)." : "Não há pigmentos ou corantes dissolvidos nesta fração."); return sai([{ s: { clorofila: A.dis.clorofila }, rot: "Manchas no papel: carotenos (topo), xantofilas, clorofila a, clorofila b", analise: true }], { nota: "A cromatografia em papel serve para identificar os componentes; separa quantidades muito pequenas." }); } },
  "separacao-eletrostatica": { entrada: "Sólidos secos e moídos, uns condutores (metais) e outros isolantes (plásticos)", saida: "Condutores (lançados pelo tambor) e isolantes (raspados)", cond: "Mistura seca, grãos de tamanho parecido, alta tensão", residuo: "Fração intermediária para repassar",
    f: A => seco(A, () => doisGrupos(A, id => SUBST[id].condutor, "Condutores (metais)", "Isolantes", "É preciso ter na fração materiais condutores (metais) e isolantes juntos.")) },
  "correntes-foucault": { entrada: "Sucata seca com metais não ferrosos (alumínio, cobre) e não metais", saida: "Metais não ferrosos (lançados longe) e não metais (caem perto)", cond: "Tirar o ferro antes; rotor magnético rápido", residuo: "Nenhum",
    f: A => seco(A, () => { if (Object.keys(A.sol).some(id => SUBST[id].magnetico)) return nao("Há ferro nesta fração: retire-o antes com separação magnética (ele grudaria no rotor)."); return doisGrupos(A, id => SUBST[id].condutor, "Metais não ferrosos (lançados)", "Não metais (caem perto)", "É preciso ter metais não ferrosos (alumínio, cobre) junto com não metais."); }) }
};

/* executa uma sequência de blocos; cada bloco vai para a primeira fração em que funciona */
export function executar(inicial, passos){
  let ativas = [{ s: limpa(inicial), rot: "Mistura inicial", id: 0 }], seq = 1;
  const log = [], perdas = [];
  for (const met of passos) {
    const R = REGRAS[met];
    if (!R) { log.push({ met, ok: false, motivo: "Bloco desconhecido." }); continue; }
    let feito = null, motivo = "";
    for (let i = 0; i < ativas.length; i++) {
      if (ativas[i].analise) continue;
      if (met === "dissolucao-fracionada" && ativas[i].preparo) continue;
      const r = R.f(analisar(ativas[i].s));
      if (r.ok && r.saidas.length + r.perdas.length >= (r.saidas.some(x => x.analise || x.preparo) ? 1 : 2)) { feito = { i, r }; break; }
      if (!motivo) motivo = r.ok ? "Nada foi separado nesta fração." : r.motivo;
    }
    if (!feito) { log.push({ met, ok: false, motivo }); continue; }
    const entrada = ativas[feito.i], novas = feito.r.saidas.map(x => ({ ...x, id: seq++ }));
    ativas.splice(feito.i, 1, ...novas); perdas.push(...feito.r.perdas);
    log.push({ met, ok: true, entrada, saidas: novas, perdas: feito.r.perdas, nota: feito.r.nota });
  }
  return { ativas, perdas, log };
}
/* pureza (fração em massa) de uma substância na melhor fração */
export function melhorPureza(ativas, id){
  let best = 0; for (const f of ativas) { const t = total(f.s); if (t > EPS && f.s[id]) best = Math.max(best, f.s[id] / t); } return best;
}
export const pureza = (s, id) => (s[id] || 0) / (total(s) || 1);
export { total };
