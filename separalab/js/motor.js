/* SeparaLab 360° · motor de classificação de sistemas
   Decide fases, componentes e estados a partir das propriedades cadastradas (materiais.js), das quantidades
   e das condições (T, P, agitação, tempo de repouso). Não usa tabela de respostas prontas.

   Modelo e simplificações (mostradas ao estudante em "Como o MixBuilder decide"):
   - Estado final de equilíbrio na temperatura T. Exceções cinéticas: agitação e sedimentação (lei de Stokes).
   - Uma substância pura coexiste em dois estados só na temperatura de transição (com tolerância de 0,5 °C).
   - Solubilidade pelas curvas da tabela; dois solutos no mesmo solvente são tratados de forma independente.
   - Propriedades coligativas: abaixamento da temperatura de fusão e elevação da de ebulição da água (ΔT = K·m·i).
   - Líquidos: água e os líquidos miscíveis com ela formam uma fase; óleo e hexano formam outra.
   - O ar e o vapor acima da amostra só entram no sistema quando "incluir o espaço gasoso" está ligado.
*/
import { SUBST, MAT, interp, tEbulicao, pVapor } from "./materiais.js?v=20261225w";

const TOL = 0.5, G = 9.81;
export const NOME_FASES = ["", "monofásico", "bifásico", "trifásico", "tetrafásico"];
export const nomeFases = n => n <= 4 ? NOME_FASES[n] : "polifásico";
const NOME_ESTADO = { s: "sólido", l: "líquido", g: "gasoso" };

/* soma as substâncias dos materiais adicionados, guardando a forma em que cada parte entrou */
function juntar(itens){
  const S = {}, notas = [];
  for (const it of itens) {
    const m = MAT[it.mat]; if (!m || !(it.massa > 0)) continue;
    if (m.nota && !notas.includes(m.nota)) notas.push(m.nota);
    for (const [id, f, forma] of m.subs) {
      const x = S[id] || (S[id] = { id, massa: 0, formas: {} });
      x.massa += it.massa * f; x.formas[forma] = (x.formas[forma] || 0) + it.massa * f;
    }
  }
  return { S, notas };
}

/* estado estável de uma substância pura (antes das misturas) */
function estadoPuro(id, T, P, formas, tfEf){
  const s = SUBST[id]; const tf = tfEf ?? s.tf, te = tEbulicao(id, P);
  if (s.tipo === "dispersao") return { [Object.keys(formas)[0] === "s" ? "s" : "l"]: 1 };
  if (s.sublimaA !== undefined) return T > s.sublimaA ? { g: 1 } : { s: 1 };
  const tem = k => (formas[k] || 0) > 0;
  const ok = [];
  if ((tf === undefined || tf === null) && !s.rho.l) ok.push("s"); // sólido que não funde (decompõe ou não tem fusão definida)
  else if (tf === undefined || tf === null) ok.push(te !== null && te !== undefined && T >= te ? "g" : "l");
  else if (T < tf - TOL) ok.push("s");
  else if (T <= tf + TOL) { if (tem("s")) ok.push("s"); if (tem("l") || tem("dissolvido")) ok.push("l"); if (!ok.length) ok.push(T < tf ? "s" : "l"); }
  else if (te === null || te === undefined || T < te - TOL) ok.push("l");
  else if (T <= te + TOL) { if (tem("l") || tem("s")) ok.push("l"); if (tem("g")) ok.push("g"); if (!ok.length) ok.push("l"); }
  else ok.push("g");
  // ponto triplo: os três estados só coexistem quando T ≈ tf ≈ te(P)
  if (tf !== undefined && te !== null && Math.abs(T - tf) <= TOL && Math.abs(T - te) <= TOL) { ok.length = 0; ["s", "l", "g"].forEach(k => tem(k) && ok.push(k)); }
  if (ok.length === 1) return { [ok[0]]: 1 };
  const tot = ok.reduce((a, k) => a + (k === "l" ? (formas.l || 0) + (formas.dissolvido || 0) : formas[k] || 0), 0) || 1;
  return Object.fromEntries(ok.map(k => [k, (k === "l" ? (formas.l || 0) + (formas.dissolvido || 0) : formas[k] || 0) / tot]));
}

/* densidade aproximada de uma fase líquida: soma dos volumes (sem contração de mistura) */
function densidadeLiquida(f){
  let m = 0, v = 0;
  for (const [id, x] of Object.entries(f.subs)) { const s = SUBST[id]; m += x; v += s.tipo === "soluto" ? x * (s.vap ?? 0.4) : x / (s.rho.l || s.rho.s || 1); }
  return v > 0 ? m / v : 1;
}
/* velocidade de sedimentação (Stokes), m/s; positiva = desce */
export function stokes(rhoP, rhoF, r, mu = 1e-3, g = G){ return 2 / 9 * (rhoP - rhoF) * g * r * r / mu; }   // SI: kg/m³, m, Pa·s
const stokesGcm = (rhoP, rhoF, r, mu, g) => stokes(rhoP * 1000, rhoF * 1000, r, mu, g);              // densidades do banco estão em g/cm³

/**
 * classificar({ itens:[{mat, massa}], T, P, gas, fechado, agitado, repouso, gMult })
 * devolve { fases:[], componentes:[], estados:[], nFases, nComp, homogeneo, nome, tipo, avisos:[], saiu:[], gibbs, metodos:[] }
 */
export function classificar(cfg){
  const T = cfg.T ?? 25, P = cfg.P ?? 1, gas = !!cfg.gas, fechado = !!cfg.fechado, repouso = cfg.repouso ?? 600, gMult = cfg.gMult || 1;
  const { S, notas } = juntar(cfg.itens || []);
  const avisos = [...notas], saiu = [];
  const comps = Object.keys(S).filter(id => S[id].massa > 0);

  // 1) dissolução e coligativas (duas passagens: o soluto muda a fusão/ebulição da água)
  let tfAgua = 0, teAgua = tEbulicao("agua", P);
  // solutos aquosos com toda a água líquida: define o ponto de congelamento da solução e o congelamento parcial
  const cong = { nOsm: 0, W: S.agua ? S.agua.massa : 0, solutos: [] };
  if (cong.W > 0) for (const id of comps) { const s = SUBST[id]; if (s.tipo !== "soluto" || !s.M || !(s.em || []).includes("aquoso")) continue;
    const sol0 = interp(s.sol || [[0, 0]], Math.max(0, Math.min(100, T))), d = Math.min(S[id].massa, cong.W * sol0 / 100);
    cong.nOsm += d / s.M * (s.i || 1); cong.solutos.push([d, interp(s.sol || [[0, 0]], 0)]); }
  cong.tf = -1.86 * cong.nOsm / (cong.W / 1000 || 1);
  let est = {}, dissolvido = {}, excesso = {};
  for (let pass = 0; pass < 3; pass++) {
    est = {};
    for (const id of comps) {
      const s = SUBST[id];
      if (id === "agua") est[id] = estadoAgua(S[id], T, P, tfAgua, teAgua, cong);
      else if (s.tipo === "soluto") est[id] = { s: 1 };
      else est[id] = estadoPuro(id, T, P, S[id].formas);
    }
    // solventes líquidos disponíveis por grupo
    const liq = id => (est[id] && est[id].l ? est[id].l * S[id].massa : 0);
    const grupos = gruposLiquidos(comps.filter(id => liq(id) > 0), S);
    dissolvido = {}; excesso = {};
    for (const id of comps) {
      const s = SUBST[id]; if (s.tipo !== "soluto") continue;
      const dest = grupos.find(gr => (s.em || []).includes(gr.tipo));
      if (!dest) { excesso[id] = S[id].massa; continue; }
      const massaSolv = dest.ids.reduce((a, j) => a + liq(j), 0);
      let lim;
      if (dest.tipo === "aquoso") { const agua = dest.ids.includes("agua") ? liq("agua") : dest.ids.includes("plasma") ? liq("plasma") : 0; lim = agua * interp(s.sol || [[0, s.solOrg || 0]], Math.max(0, Math.min(100, T))) / 100;
        const outros = massaSolv - agua; if (outros > 0 && agua > 0 && id === "nacl") lim *= agua / massaSolv; // sal quase não dissolve em etanol
      } else lim = massaSolv * (s.solOrg || 0) / 100;
      // forma "dissolvido" (ex.: lactose no leite) conta como já dissolvida
      const d = Math.min(S[id].massa, lim);
      dissolvido[id] = { massa: d, fase: dest.chave }; if (S[id].massa - d > 1e-6) excesso[id] = S[id].massa - d;
    }
    // coligativas na fase aquosa
    const molal = molalidadeAquosa(S, est, dissolvido);
    const ntfAgua = -1.86 * molal, nteAgua = tEbulicao("agua", P) + 0.512 * molal;
    if (Math.abs(ntfAgua - tfAgua) < 1e-3 && Math.abs(nteAgua - teAgua) < 1e-3) break;
    tfAgua = ntfAgua; teAgua = nteAgua;
  }
  if (cong.tf < -0.05 && S.agua) avisos.push(`Os solutos dissolvidos abaixam a temperatura de congelamento da água para cerca de ${fmt(cong.tf)} °C e elevam a de ebulição para cerca de ${fmt(teAgua)} °C (modelo ideal).`);
  if (est.agua && est.agua.s > 0 && est.agua.l > 0 && cong.nOsm > 0) avisos.push(`Parte da água congelou: o gelo sai puro e a solução que resta fica mais concentrada (${fmt(est.agua.l * 100, 0)}% da água continua líquida).`);

  // 2) o que vira gás: em recipiente aberto sai do sistema; fechado, forma a fase gasosa
  const fases = [];
  const gasosos = comps.filter(id => est[id] && est[id].g);
  const mGas = {};
  for (const id of gasosos) {
    const mg = est[id].g * S[id].massa;
    if (!fechado && SUBST[id].tipo !== "gas" && !(S[id].formas.g > 0)) { saiu.push({ id, massa: mg, motivo: `${SUBST[id].nome} passou a gás e escapou do recipiente aberto` }); continue; }
    mGas[id] = mg;
  }
  // vapor em equilíbrio com o líquido, quando o espaço gasoso faz parte do sistema
  if (gas) for (const id of comps) { const pv = pVapor(id, T); if (pv && est[id] && est[id].l && !mGas[id]) mGas[id] = 0; }
  if (Object.keys(mGas).length) {
    const gasesReais = Object.keys(mGas).filter(id => SUBST[id].tipo === "gas" || S[id].formas.g > 0 || mGas[id] > 0);
    if (gas || gasesReais.length) fases.push({ chave: "gas", estado: "g", nome: "Fase gasosa", subs: Object.fromEntries(Object.keys(mGas).map(id => [id, mGas[id]])), rho: 0.0012 });
  }

  // 3) fases líquidas (miscibilidade)
  const liqIds = comps.filter(id => est[id] && est[id].l && SUBST[id].tipo !== "dispersao");
  for (const gr of gruposLiquidos(liqIds, S)) {
    const subs = {};
    for (const id of gr.ids) subs[id] = est[id].l * S[id].massa;
    for (const [id, d] of Object.entries(dissolvido)) if (d.fase === gr.chave && d.massa > 0) subs[id] = d.massa;
    const f = { chave: gr.chave, estado: "l", tipoLiq: gr.tipo, subs };
    f.rho = densidadeLiquida(f);
    f.nome = nomeFaseLiquida(f);
    fases.push(f);
  }
  // 4) dispersões (coloide/células): fase própria, vista só ao microscópio
  for (const id of comps.filter(id => SUBST[id].tipo === "dispersao")) {
    const s = SUBST[id];
    fases.push({ chave: "disp-" + id, estado: s.rho.l ? "l" : "s", disperso: true, nome: s.nome, subs: { [id]: S[id].massa }, rho: s.rho.l || s.rho.s, raio: s.r, micro: s.r < 1e-5 });
  }
  // 5) sólidos: cada substância sólida não dissolvida é uma fase (cristais diferentes)
  for (const id of comps) {
    const s = SUBST[id]; if (s.tipo === "dispersao") continue;
    let ms = 0;
    if (s.tipo === "soluto") ms = excesso[id] || 0;
    else if (est[id] && est[id].s) ms = est[id].s * S[id].massa;
    if (ms <= 1e-6) continue;
    fases.push({ chave: "sol-" + id, estado: "s", nome: s.nome + (id === "agua" ? " (gelo)" : s.tipo === "soluto" ? " não dissolvido (corpo de fundo)" : ""), subs: { [id]: ms }, rho: s.rho.s, d: s.d });
  }

  // 6) posição, aparência e sedimentação
  const liquidas = fases.filter(f => f.estado === "l" && !f.disperso).sort((a, b) => a.rho - b.rho);
  const meio = liquidas.length ? liquidas[liquidas.length - 1] : null; // a fase líquida mais densa fica embaixo
  for (const f of fases) {
    if (f.estado === "g") { f.posicao = "acima de tudo"; continue; }
    if (f.estado === "l" && !f.disperso) { const i = liquidas.indexOf(f); f.posicao = liquidas.length === 1 ? "camada líquida" : i === 0 ? "camada de cima" : i === liquidas.length - 1 ? "camada de baixo" : "camada do meio"; continue; }
    if (!liquidas.length) { f.posicao = f.estado === "s" ? "no recipiente, entre os outros sólidos" : "disperso"; continue; }
    const acima = liquidas.filter(l => l.rho < f.rho), abaixo = liquidas.filter(l => l.rho >= f.rho);
    if (f.disperso) {
      const ref = meio, v = stokesGcm(f.rho, ref.rho, f.raio, 1.5e-3, G * gMult), dist = Math.abs(v) * repouso;
      f.posicao = f.micro && gMult < 50 ? "espalhado no líquido (só visível ao microscópio)" : dist > 0.08 ? (v > 0 ? "no fundo (sedimentou)" : "em cima (subiu)") : "espalhado no líquido";
      continue;
    }
    if (!abaixo.length) f.posicao = "no fundo";
    else if (!acima.length) f.posicao = "boiando em cima";
    else f.posicao = `entre ${acima[acima.length - 1].nome.toLowerCase()} e ${abaixo[0].nome.toLowerCase()}`;
    // sólidos finos agitados demoram a assentar (Stokes)
    if (cfg.agitado && f.d && f.d < 0.1) {
      const r = f.d / 2 / 1000, v = stokesGcm(f.rho, abaixo[0] ? abaixo[0].rho : meio.rho, r, 1e-3, G * gMult), t = 0.08 / Math.max(Math.abs(v), 1e-12);
      if (repouso < t) { f.suspenso = Math.max(0, 1 - repouso / t); f.posicao = "em suspensão (turvando o líquido)"; f.tempoAssentar = t; }
    }
  }
  if (cfg.agitado && liquidas.length > 1) {
    const [a, b] = [liquidas[0], liquidas[1]], v = stokesGcm(b.rho, a.rho, 50e-6, 1e-3, G * gMult), t = 0.08 / Math.max(Math.abs(v), 1e-12);
    if (repouso < t) { a.emulsao = true; avisos.push(`Agitados, os líquidos imiscíveis formam gotículas (emulsão temporária). Continuam sendo ${liquidas.length} fases: gotas separadas de uma mesma substância pertencem à mesma fase. Em repouso, elas se juntam em cerca de ${tempo(t)}.`); }
  }

  // 7) classificação
  const nF = fases.length;
  const simplificados = comps.filter(id => SUBST[id].simplificado);
  const componentes = comps.filter(id => !saiu.some(s => s.id === id && s.massa >= S[id].massa - 1e-9));
  const nC = componentes.length;
  const estados = [...new Set(fases.map(f => f.estado))];
  const micro = fases.some(f => f.disperso && f.micro);
  const homogeneo = nF === 1;
  let tipo;
  if (nC === 0) tipo = "Sistema vazio";
  else if (nC === 1) tipo = nF === 1 ? "Substância pura" : `Substância pura em ${nF} estados físicos`;
  else if (homogeneo) tipo = fases[0].estado === "g" ? "Mistura homogênea (mistura gasosa)" : fases[0].estado === "l" ? "Mistura homogênea (solução líquida)" : "Mistura homogênea (solução sólida)";
  else if (micro) tipo = "Mistura heterogênea (coloide: a olho nu parece homogênea)";
  else if (fases.some(f => f.suspenso)) tipo = "Mistura heterogênea (suspensão)";
  else if (fases.some(f => f.emulsao)) tipo = "Mistura heterogênea (emulsão temporária)";
  else tipo = "Mistura heterogênea";
  if (simplificados.length) avisos.push("Simplificação: " + simplificados.map(id => SUBST[id].simplificado).join(" "));
  if (S.ferro && S.enxofre && T > 100) avisos.push("Atenção: ferro e enxofre aquecidos fortemente reagem e formam sulfeto de ferro (FeS), uma substância nova. Isso é transformação química, não separação. O MixBuilder não simula essa reação.");
  if (saiu.length) avisos.push(saiu.map(s => s.motivo).join(". ") + ".");
  if (cfg.itens && cfg.itens.some(i => MAT[i.mat] && MAT[i.mat].virtual)) avisos.push("Este sistema usa material que, por segurança, fica só no laboratório virtual (inflamável ou tóxico).");

  return {
    T, P, fases, componentes, estados, nFases: nF, nComp: nC, homogeneo, nome: nF ? `${homogeneo ? "homogêneo" : "heterogêneo"} ${nomeFases(nF)}` : "—",
    tipo, avisos, saiu, aparenciaHomogenea: micro && fases.filter(f => !f.disperso).length === 1, tfAgua, teAgua,
    gibbs: nC ? { C: nC, P: nF, F: nC - nF + 2 } : null, metodos: metodosPossiveis(fases, S)
  };
}

/* água: gelo e líquido em equilíbrio com solutos (a água congelada não leva o soluto) */
function estadoAgua(x, T, P, tfSol, teSol, cong){
  // cong: solutos aquosos calculados como se toda a água estivesse líquida (nOsm em mol de partículas, W em g)
  if (!cong || cong.nOsm <= 0) return estadoPuro("agua", T, P, x.formas, 0);
  if (T >= teSol - TOL) return T <= teSol + TOL ? { l: 1 } : { g: 1 };
  if (T >= cong.tf - TOL) return { l: 1 };
  // abaixo do ponto de congelamento da solução: sai gelo puro até a solução restante congelar exatamente a T (crioscopia, modelo ideal)
  const w = cong.nOsm * 1000 * 1.86 / (-T);
  const saturou = cong.solutos.some(([d, sol]) => d / w * 100 > sol);   // a solução restante saturaria: ponto eutético, tudo solidifica
  if (saturou || w <= 0) return { s: 1 };
  const fl = Math.min(1, w / cong.W);
  return { s: 1 - fl, l: fl };
}
function molalidadeAquosa(S, est, dissolvido){
  const agua = S.agua && est.agua && est.agua.l ? est.agua.l * S.agua.massa : 0; if (agua <= 0) return 0;
  let n = 0;
  for (const [id, d] of Object.entries(dissolvido)) { const s = SUBST[id]; if (s.M && s.em && s.em.includes("aquoso")) n += d.massa / s.M * (s.i || 1); }
  return n / (agua / 1000);
}
/* agrupa líquidos em fases: água + miscíveis; óleo/hexano à parte; sem água, etanol não se mistura com óleo (simplificação) */
function gruposLiquidos(ids, S){
  const out = [], tem = id => ids.includes(id);
  const aquoso = ids.filter(id => SUBST[id].grupo === "aquoso");
  const anfi = ids.filter(id => SUBST[id].grupo === "anfifilico");
  const apolar = ids.filter(id => SUBST[id].grupo === "apolar");
  if (aquoso.length) out.push({ chave: "aq", tipo: "aquoso", ids: [...aquoso, ...anfi] });
  else if (anfi.length) {
    if (apolar.length && !(tem("hexano") || tem("acetona"))) out.push({ chave: "anf", tipo: "anfifilico", ids: anfi });
    else { out.push({ chave: "org", tipo: "apolar", ids: [...anfi, ...apolar] }); return out; }
  }
  if (apolar.length) out.push({ chave: "org", tipo: "apolar", ids: apolar });
  return out;
}
function nomeFaseLiquida(f){
  const ids = Object.keys(f.subs), solv = ids.filter(id => SUBST[id].tipo === "solvente"), sol = ids.filter(id => SUBST[id].tipo === "soluto");
  const n = solv.map(id => SUBST[id].nome.toLowerCase()).join(" + ");
  return (sol.length ? `Solução (${n} com ${sol.map(id => SUBST[id].nome.split(" (")[0].toLowerCase()).join(" e ")} dissolvido)` : solv.length > 1 ? `Solução (${n})` : SUBST[solv[0]].nome + " líquida").replace("óleo de soja líquida", "óleo de soja");
}

/* processos que fazem sentido para a estrutura de fases (cada um com o porquê) */
export function metodosPossiveis(fases, S){
  const m = new Map(), add = (id, pq) => { if (!m.has(id)) m.set(id, pq); };
  const liq = fases.filter(f => f.estado === "l" && !f.disperso), sol = fases.filter(f => f.estado === "s"), disp = fases.filter(f => f.disperso), gas = fases.find(f => f.estado === "g");
  if (liq.length >= 2) { add("decantacao-ll", "há líquidos imiscíveis com densidades diferentes"); add("centrifugacao", "acelera a separação das camadas"); add("sifonacao", "retira a camada de cima sem misturar"); }
  if (liq.length && sol.some(f => f.rho > liq[liq.length - 1].rho && !f.subs.agua)) { add("filtracao", "há sólido que não se dissolveu no líquido"); add("decantacao-sl", "o sólido é mais denso e assenta"); add("sifonacao", "retira o líquido de cima do sólido assentado"); }
  if (liq.length && sol.some(f => f.rho < liq[0].rho && !f.subs.agua)) { add("flotacao-densidade", "um sólido é menos denso que o líquido e boia"); add("filtracao", "o sólido não se dissolveu"); }
  if (liq.length && sol.some(f => f.suspenso)) add("centrifugacao", "partículas finas em suspensão demoram a assentar");
  if (disp.length) add("centrifugacao", "a fase dispersa é muito fina para assentar sozinha");
  for (const f of liq) {
    const ids = Object.keys(f.subs), solut = ids.filter(id => SUBST[id].tipo === "soluto"), solv = ids.filter(id => SUBST[id].tipo === "solvente");
    if (solut.length) { add("evaporacao", "há sólido dissolvido; evaporar o solvente o recupera"); add("destilacao-simples", "o solvente é volátil e o soluto não; recupera os dois"); add("cristalizacao", "o soluto forma cristais ao concentrar ou resfriar"); }
    if (solut.length >= 2) add("cristalizacao-fracionada", "dois solutos com solubilidades diferentes");
    if (solv.length >= 2) add("destilacao-fracionada", "líquidos miscíveis com temperaturas de ebulição diferentes" + (solv.includes("agua") && solv.includes("etanol") ? " (atenção: água e etanol formam azeótropo com 95,6% de etanol)" : ""));
    if (ids.includes("clorofila")) add("cromatografia-papel", "pigmentos dissolvidos com afinidades diferentes");
  }
  if (sol.length >= 2) {
    const mag = sol.filter(f => SUBST[Object.keys(f.subs)[0]].magnetico), ds = sol.map(f => f.d || 1), rhos = sol.map(f => f.rho);
    if (mag.length && mag.length < sol.length) add("separacao-magnetica", "um dos sólidos é ferromagnético");
    if (Math.max(...ds) / Math.min(...ds) >= 4) add("peneiracao", "os sólidos têm tamanhos de grão bem diferentes");
    if (Math.max(...ds) >= 5) add("catacao", "há pedaços grandes que dá para pegar com pinça ou à mão");
    if (!liq.length && sol.some(f => SUBST[Object.keys(f.subs)[0]].leve || f.rho < 0.6)) add("ventilacao", "um sólido é bem mais leve e o ar o leva");
    if (Math.max(...rhos) / Math.min(...rhos) >= 2.5) add("levigacao", "densidades muito diferentes: a água corrente arrasta o mais leve");
    if (sol.some(f => SUBST[Object.keys(f.subs)[0]].tipo === "soluto") || sol.some(f => Object.keys(f.subs)[0] === "enxofre")) add("dissolucao-fracionada", "um sólido se dissolve num solvente e o outro não");
    if (sol.some(f => SUBST[Object.keys(f.subs)[0]].sublima)) add("sublimacao", "um dos sólidos sublima");
    const tfs = sol.map(f => SUBST[Object.keys(f.subs)[0]].tf).filter(x => x !== undefined && x !== null);
    if (tfs.length >= 2 && Math.min(...tfs) < 300 && Math.max(...tfs) - Math.min(...tfs) > 100) add("fusao-fracionada", "os sólidos têm temperaturas de fusão bem diferentes");
  }
  if (gas && Object.keys(gas.subs).length >= 2) add("liquefacao-fracionada", "mistura de gases com temperaturas de ebulição diferentes");
  return [...m].map(([id, porque]) => ({ id, porque }));
}

export const fmt = (x, d = 1) => Number(x).toLocaleString("pt-BR", { maximumFractionDigits: d });
export function tempo(s){ if (s < 90) return `${fmt(s, 0)} s`; if (s < 5400) return `${fmt(s / 60, 0)} min`; if (s < 172800) return `${fmt(s / 3600, 1)} h`; return `${fmt(s / 86400, 0)} dias`; }
export const nomeEstado = k => NOME_ESTADO[k];
