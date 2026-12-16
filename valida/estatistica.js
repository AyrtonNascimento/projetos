/* =========================================================
   GEPTEC Valida · motor estatístico (sem tela; funciona no navegador e no Node)
   Fórmulas e cortes: Protocolo de Validação GEPTEC/IFAL, Seção 7, e a planilha de análise do grupo.
   Regras: resposta em branco = dado ausente (nunca zero); sem requisito atendido, o teste não é feito
   e a função devolve { motivo }. Testes em valida/testes.mjs, conferidos com valores publicados (R/SciPy).
   ========================================================= */
(function (raiz) {
  "use strict";
  const CORTES = { ivci: 0.78, ivce: 0.90, concordancia: 0.80, alfa: 0.70, sus: 68, zif: 0.80, mediacao: 0.60, juiz: 5 };
  const num = a => a.filter(v => typeof v === "number" && Number.isFinite(v));
  const soma = a => a.reduce((s, v) => s + v, 0);
  const media = a => a.length ? soma(a) / a.length : null;
  const variancia = a => { if (a.length < 2) return null; const m = media(a); return soma(a.map(v => (v - m) ** 2)) / (a.length - 1); };
  const dp = a => { const v = variancia(a); return v === null ? null : Math.sqrt(v); };
  const quantil = (a, q) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), p = (s.length - 1) * q, i = Math.floor(p); return s[i] + (p - i) * ((s[i + 1] ?? s[i]) - s[i]); };
  const mediana = a => quantil(a, 0.5);
  const moda = a => { if (!a.length) return []; const f = {}; a.forEach(v => { f[v] = (f[v] || 0) + 1; }); const m = Math.max(...Object.values(f)); return Object.keys(f).filter(k => f[k] === m).map(Number); };

  /* ---------- distribuições ---------- */
  function lgama(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const k of c) s += k / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
  function betaInc(a, b, x) {   // beta incompleta regularizada (fração contínua de Lentz)
    if (x <= 0) return 0; if (x >= 1) return 1;
    const f = Math.exp(lgama(a + b) - lgama(a) - lgama(b) + a * Math.log(x) + b * Math.log(1 - x));
    const cf = (a, b, x) => { let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < 1e-300) d = 1e-300; d = 1 / d; let h = d;
      for (let m = 1; m <= 300; m++) { const m2 = 2 * m; let k = m * (b - m) * x / ((a + m2 - 1) * (a + m2)); d = 1 + k * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + k / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; h *= d * c;
        k = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1)); d = 1 + k * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + k / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-14) break; } return h; };
    return x < (a + 1) / (a + b + 2) ? f * cf(a, b, x) / a : 1 - f * cf(b, a, 1 - x) / b;
  }
  const pT = (t, gl) => betaInc(gl / 2, 0.5, gl / (gl + t * t));   // bilateral
  function qT(p, gl) { let a = 0, b = 1000; for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (pT(m, gl) > p) a = m; else b = m; } return (a + b) / 2; }
  function gamaIncQ(a, x) {   // gama incompleta superior regularizada
    if (x <= 0) return 1;
    if (x < a + 1) { let s = 1 / a, t = s; for (let n = 1; n < 500; n++) { t *= x / (a + n); s += t; if (Math.abs(t) < Math.abs(s) * 1e-16) break; } return 1 - s * Math.exp(-x + a * Math.log(x) - lgama(a)); }
    let b = x + 1 - a, c = 1e300, d = 1 / b, h = d; for (let i = 1; i < 500; i++) { const k = -i * (i - a); b += 2; d = k * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + k / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-15) break; }
    return Math.exp(-x + a * Math.log(x) - lgama(a)) * h;
  }
  const caudaN = z => z >= 0 ? 0.5 * gamaIncQ(0.5, z * z / 2) : 1 - 0.5 * gamaIncQ(0.5, z * z / 2);   // P(Z > z)
  function qN(p) {   // inversa da normal (Acklam + um passo de Halley)
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.3577518672690, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
      c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    let x; if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    else if (p > 1 - 0.02425) return -qN(1 - p);
    else { const q = p - 0.5, r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
    const e = (1 - caudaN(x)) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2); return x - u / (1 + x * u / 2);
  }
  const comb = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };

  /* ---------- descritivas ---------- */
  function descritiva(bruto) {
    const a = num(bruto), n = a.length;
    if (!n) return { n: 0, ausentes: bruto.length };
    const s = dp(a), ep = s === null ? null : s / Math.sqrt(n), t = n > 1 ? qT(0.05, n - 1) : null;
    return { n, ausentes: bruto.length - n, media: media(a), mediana: mediana(a), moda: moda(a), dp: s, variancia: variancia(a), min: Math.min(...a), max: Math.max(...a), q1: quantil(a, .25), q3: quantil(a, .75), ic95: ep === null ? null : [media(a) - t * ep, media(a) + t * ep] };
  }
  const wilson = (x, n) => { if (!n) return null; const z = 1.959964, p = x / n, d = 1 + z * z / n, c = p + z * z / (2 * n), e = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [Math.max(0, (c - e) / d), Math.min(1, (c + e) / d)]; };

  /* ---------- juízes: IVC, kappa modificado e CVR ---------- */
  function cvrCritico(n) {   // menor número de "essencial" cuja chance ao acaso é ≤ 5% (binomial unilateral; Ayre e Scally, 2014)
    if (n < 5) return null;
    let ac = 0, k = -1; while (ac < 0.95 - 1e-12) { k++; ac += comb(n, k) * 0.5 ** n; }
    const min = k + 1; return { min, cvr: (min - n / 2) / (n / 2) };
  }
  function itemJuizes(rel, ess) {   // rel: notas 1–4; ess: "E" | "U" | "N"
    const r = num(rel), n = r.length, A = r.filter(v => v >= 3).length, e = ess.filter(v => v === "E" || v === "U" || v === "N"), ne = e.filter(v => v === "E").length, o = { n, A, nEss: e.length, ne };
    if (n) { o.ivc = A / n; const pc = comb(n, A) * 0.5 ** n; o.pc = pc; o.kappa = (o.ivc - pc) / (1 - pc); o.classe = o.kappa >= 0.74 ? "Excelente" : o.kappa >= 0.60 ? "Bom" : o.kappa >= 0.40 ? "Regular" : "Ruim"; }
    if (e.length) { o.cvr = (ne - e.length / 2) / (e.length / 2); o.critico = cvrCritico(e.length); }
    const cv = o.cvr !== undefined && o.critico ? o.cvr >= o.critico.cvr - 1e-9 : null;
    o.decisao = !n ? "Sem dados" : o.ivc >= CORTES.ivci - 1e-9 ? (cv === null ? "CVR pendente" : cv ? "Manter" : "Avaliar fusão ou retirada") : o.ivc >= 0.5 ? "Revisar e reenviar" : "Excluir ou reformular";
    if (n && n < 6 && o.ivc < 1 && o.decisao === "Manter") o.decisao = "Revisar e reenviar";   // com 3 a 5 juízes, todos precisam concordar
    return o;
  }
  function escalaJuizes(itens) { const v = itens.filter(i => i.n); if (!v.length) return null; return { k: v.length, ivce: media(v.map(i => i.ivc)), ivcu: v.filter(i => i.ivc === 1).length / v.length }; }

  /* ---------- escalas de 5 pontos ---------- */
  const inverter = v => typeof v === "number" ? 6 - v : v;
  function itemLikert(bruto, inv) {
    const a = num(bruto).map(v => inv ? 6 - v : v), n = a.length, f = [1, 2, 3, 4, 5].map(k => a.filter(v => v === k).length), fav = f[3] + f[4];
    return { n, ausentes: bruto.length - n, f, fav, conc: n ? fav / n : null, ic95: wilson(fav, n), rm: media(a), dp: dp(a), mediana: mediana(a), moda: moda(a) };
  }
  function alfa(matriz) {   // linhas = respondentes, colunas = itens (já invertidos); só respondentes completos
    const c = matriz.filter(l => l.every(v => typeof v === "number")), k = matriz[0] ? matriz[0].length : 0;
    const base = { n: c.length, k, incompletos: matriz.length - c.length };
    if (k < 2) return { ...base, motivo: "São necessários pelo menos 2 itens." };
    if (c.length < 3) return { ...base, motivo: "São necessários pelo menos 3 respondentes com todos os itens respondidos." };
    const vt = variancia(c.map(soma)); if (!vt) return { ...base, motivo: "Sem variação entre os respondentes: o alfa não pode ser calculado." };
    const vi = soma([...Array(k)].map((_, j) => variancia(c.map(l => l[j])))); return { ...base, alfa: k / (k - 1) * (1 - vi / vt) };
  }
  function sus(r) {   // r = [S01..S10]; só com as 10 respostas
    if (r.length !== 10 || r.some(v => typeof v !== "number")) return null;
    return 2.5 * soma(r.map((v, i) => i % 2 ? 5 - v : v - 1));
  }
  const classeSus = m => m >= 85 ? "Excelente" : m >= 68 ? "Boa (acima da média)" : m >= 51 ? "Aceitável" : "Abaixo do aceitável";

  /* ---------- pré e pós-teste ---------- */
  function shapiro(bruto) {   // Royston (1995), algoritmo AS R94
    const x = num(bruto).sort((a, b) => a - b), n = x.length;
    if (n < 3) return { n, motivo: "O teste de Shapiro-Wilk exige pelo menos 3 valores." };
    if (n > 5000) return { n, motivo: "Amostra acima de 5000 valores." };
    if (x[n - 1] - x[0] < 1e-12) return { n, motivo: "Todos os valores são iguais: não há o que testar." };
    const m = x.map((_, i) => qN((i + 1 - 0.375) / (n + 0.25))), mm = soma(m.map(v => v * v)), u = 1 / Math.sqrt(n), pol = (c, v) => c.reduce((s, k) => s * v + k, 0); let a;
    if (n === 3) a = [-Math.SQRT1_2, 0, Math.SQRT1_2];
    else {
      const an = pol([-2.706056, 4.434685, -2.071190, -0.147981, 0.221157, m[n - 1] / Math.sqrt(mm)], u);
      if (n <= 5) { const phi = (mm - 2 * m[n - 1] ** 2) / (1 - 2 * an * an); a = m.map(v => v / Math.sqrt(phi)); a[n - 1] = an; a[0] = -an; }
      else { const an1 = pol([-3.582633, 5.682633, -1.752461, -0.293762, 0.042981, m[n - 2] / Math.sqrt(mm)], u), phi = (mm - 2 * m[n - 1] ** 2 - 2 * m[n - 2] ** 2) / (1 - 2 * an * an - 2 * an1 * an1); a = m.map(v => v / Math.sqrt(phi)); a[n - 1] = an; a[0] = -an; a[n - 2] = an1; a[1] = -an1; }
    }
    const md = media(x), W = Math.min(1, soma(a.map((v, i) => v * x[i])) ** 2 / soma(x.map(v => (v - md) ** 2))); let p;
    if (n === 3) p = Math.max(0, 6 / Math.PI * (Math.asin(Math.sqrt(W)) - Math.asin(Math.sqrt(0.75))));
    else if (n <= 11) { const g = -2.273 + 0.459 * n, w = -Math.log(g - Math.log(1 - W)), mu = pol([-0.0006714, 0.025054, -0.39978, 0.5440], n), s = Math.exp(pol([-0.0020322, 0.062767, -0.77857, 1.3822], n)); p = caudaN((w - mu) / s); }
    else { const l = Math.log(n), mu = pol([0.0038915, -0.083751, -0.31082, -1.5861], l), s = Math.exp(pol([0.0030302, -0.082676, -0.4803], l)); p = caudaN((Math.log(1 - W) - mu) / s); }
    return { n, W, p, normal: p >= 0.05 };
  }
  function tPareado(a, b) {
    const d = b.map((v, i) => v - a[i]), n = d.length, s = dp(d); if (n < 2 || !s) return { n, motivo: n < 2 ? "São necessários pelo menos 2 pares." : "Todas as diferenças são iguais: o teste t não se aplica." };
    const t = media(d) / (s / Math.sqrt(n)), gl = n - 1, q = qT(0.05, gl) * s / Math.sqrt(n); return { nome: "Teste t pareado", n, t, gl, p: pT(t, gl), dif: media(d), ic95: [media(d) - q, media(d) + q], efeito: media(d) / s };
  }
  function wilcoxon(a, b) {
    const d = b.map((v, i) => v - a[i]).filter(v => Math.abs(v) > 1e-12), n = d.length, zeros = a.length - n;
    if (n < 5) return { n, zeros, motivo: "São necessárias pelo menos 5 diferenças diferentes de zero para o teste de Wilcoxon." };
    const o = d.map(Math.abs).map((v, i) => ({ v, i })).sort((x, y) => x.v - y.v), r = Array(n); let emp = 0, temEmp = false;
    for (let i = 0; i < n;) { let j = i; while (j < n && Math.abs(o[j].v - o[i].v) < 1e-12) j++; const g = j - i; if (g > 1) { temEmp = true; emp += g ** 3 - g; } for (let k = i; k < j; k++) r[o[k].i] = (i + j + 1) / 2; i = j; }
    const Vp = soma(r.filter((_, i) => d[i] > 0)), tot = n * (n + 1) / 2, base = { nome: "Teste de Wilcoxon", n, zeros, V: Vp, mediana: mediana(d) };
    if (!temEmp && !zeros && n <= 40) { let c = [1]; for (let k = 1; k <= n; k++) { const x = Array(c.length + k).fill(0); c.forEach((v, i) => { x[i] += v; x[i + k] += v; }); c = x; } const m = Math.min(Vp, tot - Vp), p = 2 * soma(c.slice(0, m + 1)) / 2 ** n; return { ...base, exato: true, p: Math.min(1, p) }; }
    const mu = tot / 2, s = Math.sqrt(n * (n + 1) * (2 * n + 1) / 24 - emp / 48), z = (Vp - mu - Math.sign(Vp - mu) * 0.5) / s; return { ...base, exato: false, z, p: Math.min(1, 2 * caudaN(Math.abs(z))) };
  }
  const classeHake = g => g > 0.7 ? "Alto" : g >= 0.3 ? "Médio" : "Baixo";
  function aprendizagem(pares) {   // [{pre, pos}] em % de acertos, só quem fez os dois
    const p = pares.filter(x => typeof x.pre === "number" && typeof x.pos === "number"), n = p.length, pre = p.map(x => x.pre), pos = p.map(x => x.pos), o = { n, semPar: pares.length - n };
    if (!n) return { ...o, motivo: "Nenhum estudante com pré e pós-teste ligados pelo mesmo código pessoal." };
    o.pre = descritiva(pre); o.pos = descritiva(pos); o.ganhos = p.map(x => x.pre === 100 ? null : (x.pos - x.pre) / (100 - x.pre));
    o.hake = o.pre.media === 100 ? null : (o.pos.media - o.pre.media) / (100 - o.pre.media); o.classe = o.hake === null ? null : classeHake(o.hake);
    o.normalidade = shapiro(pos.map((v, i) => v - pre[i]));
    o.teste = n < 5 ? { n, motivo: "Amostra menor que 5 pares: o teste de hipótese não é feito." } : o.normalidade.normal ? tPareado(pre, pos) : wilcoxon(pre, pos);
    return o;
  }

  /* ---------- E-GameFlow e ZIF ---------- */
  const situacaoZif = v => v === null ? "Sem dados" : v >= CORTES.zif - 1e-9 ? "Na ZIF" : v >= CORTES.mediacao - 1e-9 ? "Mediação docente" : "Revisão do design";
  function zif(porElemento) {   // [{nome, funcao, itens:[itemLikert]}]
    return porElemento.map(e => { const n = soma(e.itens.map(i => i.n)), fav = soma(e.itens.map(i => i.fav)), v = n ? fav / n : null, f = [0, 1, 2, 3, 4].map(k => soma(e.itens.map(i => i.f[k]))); return { nome: e.nome, funcao: e.funcao, n, fav, indice: v, media: n ? soma(f.map((q, k) => q * (k + 1))) / n : null, f, situacao: situacaoZif(v) }; });
  }

  raiz.GV_EST = { CORTES, num, soma, media, variancia, dp, quantil, mediana, moda, descritiva, wilson, cvrCritico, itemJuizes, escalaJuizes, inverter, itemLikert, alfa, sus, classeSus, shapiro, tPareado, wilcoxon, classeHake, aprendizagem, situacaoZif, zif, pT, qT, qN, caudaN };
})(typeof window !== "undefined" ? window : globalThis);
