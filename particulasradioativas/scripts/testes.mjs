/* RadioLab 3D · testes do motor e da base (casos científicos obrigatórios da seção 47 do prompt).
   Uso: node scripts/testes.mjs  (sai com código 1 se algum teste falhar) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { balanco, emitir, fecha, conferir, documentada, caminhos, contar, analisar, meiaVida, GAMA_INDETERMINADA, PROCESSOS } from "../js/motor.js";
import { simbolo, zDe } from "../js/elementos.js";
import * as Pm from "../js/partida.js";
import * as Bar from "../js/baralho.js";
import { REQUISITOS, STATUS, indicadores } from "../js/auditoria-dados.js";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const D = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados/nuclideos.json"), "utf8")), B = D.nuclideos, por = new Map(B.map(n => [n.id, n]));
let ok = 0, falhas = 0;
const t = (nome, cond, extra = "") => { if (cond) { ok++; } else { falhas++; console.log(`❌ ${nome} ${extra}`); } };
const N = id => por.get(id);

/* 1. os cinco caminhos obrigatórios */
for (const [de, para, a, b] of [["u-238", "pb-206", 8, 6], ["u-235", "pb-207", 7, 4], ["th-232", "pb-208", 6, 4], ["np-237", "bi-209", 7, 4], ["np-237", "tl-205", 8, 4]]) {
  const r = balanco(N(de), N(para));
  t(`${de} → ${para}: ${a} α e ${b} β⁻`, r.ok && r.alfa === a && r.betaMenos === b, JSON.stringify(r));
  t(`${de} → ${para}: γ indeterminada`, r.gama === GAMA_INDETERMINADA && r.gamaDeterminavel === false);
  const d = documentada(B, de, para);
  t(`${de} → ${para}: transição documentada na base`, d.existe);
  t(`${de} → ${para}: todo caminho documentado tem as mesmas ${a} α e ${b} β⁻`, d.caminhos.every(c => { const k = contar(c.passos.filter(p => p !== "ti")); return k.alfa === a && k.betaMenos === b; }));
}
/* 2. gama e transição isomérica não mudam A nem Z */
const g = emitir({ A: 238, Z: 92 }, "gama"); t("γ não muda A nem Z", g.A === 238 && g.Z === 92 && g.muda === false);
const ti = emitir({ A: 234, Z: 91 }, "ti"); t("TI não muda A nem Z", ti.A === 234 && ti.Z === 91 && ti.muda === false);
t("α: A − 4 e Z − 2", (r => r.A === 234 && r.Z === 90 && r.simbolo === "Th")(emitir({ A: 238, Z: 92 }, "alfa")));
t("β⁻: Z + 1", (r => r.A === 234 && r.Z === 91 && r.simbolo === "Pa")(emitir({ A: 234, Z: 90 }, "betaMenos")));
t("β⁺ e CE: Z − 1", emitir({ A: 18, Z: 9 }, "betaMais").Z === 8 && emitir({ A: 40, Z: 19 }, "captura").Z === 18);
t("γ nunca aparece no balanço com número", Object.values(balanco(N("u-238"), N("pb-206"))).every(v => typeof v !== "number" || v === 8 || v === 6));
/* 3. chumbo e polônio */
t("Chumbo: Z = 82", zDe("Pb") === 82 && simbolo(82) === "Pb" && B.filter(n => n.simbolo === "Pb").every(n => n.Z === 82));
t("Polônio: Z = 84", zDe("Po") === 84 && simbolo(84) === "Po" && B.filter(n => n.simbolo === "Po").every(n => n.Z === 84));
t("Correção C1: o Pb-212 da base tem Z = 82", N("pb-212").Z === 82);
/* 4. quantidades negativas e fracionárias são recusadas */
t("U-238 → Pb-208 recusado (α fracionário)", (r => !r.ok && r.motivo === "fracionario")(balanco(N("u-238"), N("pb-208"))));
t("Pb-206 → U-238 recusado (A aumenta)", (r => !r.ok && r.motivo === "massa")(balanco(N("pb-206"), N("u-238"))));
t("β⁻ negativo recusado (Ra-226 → Pb-222 daria β⁻ = −4)", (r => !r.ok && r.motivo === "negativo" && r.betaMenos === -4)(balanco({ A: 226, Z: 88 }, { A: 222, Z: 82 })));
t("Rn-222 → Rn-218 fecha com 1 α e 2 β⁻", (r => r.ok && r.alfa === 1 && r.betaMenos === 2)(balanco({ A: 222, Z: 86 }, { A: 218, Z: 86 })));
t("resposta com fração é recusada", conferir(N("u-238"), N("pb-206"), { alfa: "7.5", betaMenos: 6 }).etapa === "invalido");
t("resposta negativa é recusada", conferir(N("u-238"), N("pb-206"), { alfa: 8, betaMenos: -6 }).etapa === "invalido");
t("generalizado recusa quantidade negativa", fecha(N("u-238"), N("pb-206"), { alfa: 8, betaMenos: -1 }).ok === false);
t("generalizado: 8 α e 6 β⁻ fecham U-238 → Pb-206", fecha(N("u-238"), N("pb-206"), { alfa: 8, betaMenos: 6 }).ok);
t("generalizado: com γ a mais continua fechando", fecha(N("u-238"), N("pb-206"), { alfa: 8, betaMenos: 6, gama: 5 }).ok);
/* 5. a conferência aponta a etapa do erro */
t("erro no α é apontado", conferir(N("u-238"), N("pb-206"), { alfa: 7, betaMenos: 6 }).etapa === "alfa");
t("erro no β⁻ é apontado", conferir(N("u-238"), N("pb-206"), { alfa: 8, betaMenos: 5 }).etapa === "beta");
t("número de γ é apontado como erro", conferir(N("u-238"), N("pb-206"), { alfa: 8, betaMenos: 6, gama: "3" }).etapa === "gama");
t("γ indeterminado é aceito", conferir(N("u-238"), N("pb-206"), { alfa: 8, betaMenos: 6, gama: "indeterminado" }).certo);
/* 6. balanço matemático ≠ transição documentada */
const so = analisar(B, "np-237", "pb-209"), pb205 = balanco(N("np-237"), { A: 205, Z: 82 });
t("Np-237 → Pb-209: a conta fecha e o caminho existe", so.balanco.ok && so.documentada.existe && !so.so_conta);
t("Np-237 → Pb-205: a conta fecha (8 α e 5 β⁻), mas não há transição na base", pb205.ok && pb205.alfa === 8 && pb205.betaMenos === 5 && !B.some(n => n.A === 205 && n.Z === 82));
const u238pb214 = analisar(B, "u-238", "pb-214"), th232pb206 = balanco(N("th-232"), N("pb-206"));
t("U-238 → Pb-214: conta e transição de acordo", u238pb214.balanco.ok && u238pb214.documentada.existe);
t("Th-232 → Pb-206: recusado pela conta (famílias diferentes)", !th232pb206.ok && N("th-232").familia === "4n" && N("pb-206").familia === "4n + 2");
t("U-235 → Pb-206 sem transição: séries diferentes", !documentada(B, "u-235", "pb-206").existe);
t("cada série fica numa família de massa (A mod 4)", D.series.every(s => s.membros.every(id => N(id).A % 4 === N(s.inicio).A % 4)));
/* 7. ramificações */
const bi212 = documentada(B, "bi-212", "pb-208");
t("Bi-212 → Pb-208: dois caminhos (via Po-212 e via Tl-208)", bi212.caminhos.length === 2 && bi212.caminhos.some(c => c.ids.includes("po-212")) && bi212.caminhos.some(c => c.ids.includes("tl-208")));
t("Bi-212: as duas ramificações somam 100 %", Math.abs(bi212.prob - 1) < 1e-9, String(bi212.prob));
t("Bi-212: 64,06 % por β⁻ e 35,94 % por α (IAEA)", (m => m.betaMenos === 64.06 && m.alfa === 35.94)(Object.fromEntries(N("bi-212").modos.map(m => [m.tipo, m.pct]))));
t("ramificações dos dois lados dão as mesmas contas", bi212.caminhos.every(c => (k => k.alfa === 1 && k.betaMenos === 1)(contar(c.passos))));
t("Bi-214 também se ramifica (Po-214 e Tl-210)", N("bi-214").modos.length === 2 && N("bi-214").modos.every(m => m.produto));
t("Ac-227 se ramifica (Th-227 e Fr-223)", (p => p.includes("th-227") && p.includes("fr-223"))(N("ac-227").modos.map(m => m.produto)));
t("Th-234 leva ao isômero Pa-234m, e a TI dele ao Pa-234", N("th-234").modos[0].produto === "pa-234m" && N("pa-234m").modos.some(m => m.tipo === "ti" && m.produto === "pa-234"));
/* a fonte arredonda o modo principal para 100 % quando a outra ramificação é mínima (Bi-210: β⁻ 100 % e α 0,000132 %) */
t("modos de cada nuclídeo somam 100 %, com a tolerância do arredondamento da fonte", B.every(n => n.estavel || Math.abs(n.modos.reduce((s, m) => s + m.pct, 0) + n.outros.reduce((s, m) => s + m.pct, 0) - 100) < 0.2), B.filter(n => !n.estavel && Math.abs(n.modos.reduce((s, m) => s + m.pct, 0) + n.outros.reduce((s, m) => s + m.pct, 0) - 100) >= 0.2).map(n => n.id).join(" "));
t("toda probabilidade de caminho fica entre 0 e 1", ["u-238", "u-235", "th-232", "np-237"].every(i => caminhos(B, i, D.series.find(s => s.inicio === i).fim).every(c => c.prob > 0 && c.prob <= 1)));
/* 8. a base: pelo menos 60 nuclídeos, quatro séries, campos e fonte em todos */
t("pelo menos 60 nuclídeos", B.length >= 60, String(B.length));
t("quatro séries", D.series.length === 4 && D.series.every(s => N(s.inicio) && N(s.fim)));
t("os fins das séries naturais são estáveis", ["pb-206", "pb-207", "pb-208"].every(i => N(i).estavel));
t("Bi-209 tem meia-vida longuíssima, não é estável", !N("bi-209").estavel && N("bi-209").meiaVida.unidade === "a");
t("todo registro tem A = Z + N", B.every(n => n.A === n.Z + n.N));
t("todo registro tem fonte, data e status de revisão", B.every(n => n.fonte && n.fonte.consultadoEm === "2026-12-31" && n.fonte.corteEnsdf && n.revisao && n.revisao.status === "a revisar"));
t("todo instável tem meia-vida em segundos", B.every(n => n.estavel || (n.meiaVida && n.meiaVida.segundos > 0)));
t("ids únicos", por.size === B.length);
t("meia-vida legível do U-238", meiaVida(N("u-238").meiaVida) === "4,468 × 10⁹ anos", meiaVida(N("u-238").meiaVida));
t("meia-vida legível do Po-214", meiaVida(N("po-214").meiaVida) === "163,46 microssegundos", meiaVida(N("po-214").meiaVida));
t("processos conhecidos", Object.keys(PROCESSOS).length === 6);
/* 9. a auditoria: requisitos dos 50 tópicos e percentuais só do que foi verificado */
t("auditoria cobre as 50 seções", new Set(REQUISITOS.map(r => r.secao)).size === 50, String(new Set(REQUISITOS.map(r => r.secao)).size));
t("códigos únicos na auditoria", new Set(REQUISITOS.map(r => r.cod)).size === REQUISITOS.length);
t("todo status é da lista da seção 48", REQUISITOS.every(r => STATUS.includes(r.status)));
t("requisito aprovado precisa de evidência e teste", REQUISITOS.filter(r => r.status === "Testado e aprovado").every(r => r.evidencia && r.teste));
const ind = indicadores(REQUISITOS);
t("indicadores calculados só sobre requisitos cadastrados", ind.every(i => i.total === REQUISITOS.filter(r => r.ind.includes(i.id)).length && i.pct >= 0 && i.pct <= 100));
t("pedagogia e validação não aparecem aprovadas na V1.0", ind.find(i => i.id === "pedagogica").aprovados === 0 && ind.find(i => i.id === "validacao").aprovados === 0);

/* 4. V2.0: baralho e partida (todos os modos jogáveis, em cinco níveis, 40 sorteios cada) */
D.porId = por;
{ const tc = (c, m) => t(m, c);
  const O = Bar.ORIGINAIS; tc(O.length === 80, "80 cartas originais"); tc(O.every(c => c.tipo !== "nuclideo" || por.has(c.id)), "toda carta de nuclídeo está na base");
  const k = O.reduce((s, c) => (s[c.em || "nuc"] = (s[c.em || "nuc"] || 0) + 1, s), {}); tc(k.nuc === 48 && k.alfa === 12 && k.betaMenos === 12 && k.gama === 8, "48 nuclídeos, 12 α, 12 β⁻, 8 γ " + JSON.stringify(k));
  const todas = Bar.baralho(D); tc(todas.length === 108, "baralho digital com 108 cartas: " + todas.length);
  for (const s of D.series) tc(s.membros.every(id => todas.some(c => c.id === id)), `série ${s.id}: todo membro tem carta`);
  tc(Bar.tintaSobre("#FFF112") !== "#ffffff" && Bar.tintaSobre("#16212c") === "#ffffff", "texto legível sobre a cor da carta");
  for (const nivel of ["iniciante","basico","intermediario","avancado","especialista"]) for (const modo of Pm.COM_RODADAS) for (let s=1;s<=40;s++) {
    const q = Pm.gerar(D, modo, { nivel, seed: s*7919 + nivel.length });
    tc(q.ajudas && q.ajudas.length===3 && q.ajudas.every(x=>x), `${modo}/${nivel}: 3 ajudas`);
    tc(typeof Pm.gabarito(D,q)==="string", `${modo}/${nivel}: gabarito`);
    const a=D.porId.get(q.de), b=D.porId.get(q.para);
    if (modo==="detetive") {
      const M = await import("../js/construtor-motor.js"), e = q.erro, L = q.linhas[e.i];
      tc(q.linhas.length >= 3 && Pm.corrigirDetetive(D,q,e.i).certo, `detetive acha o erro ${nivel} ${e.cat}`);
      for (let i=0;i<q.linhas.length;i++) if (i!==e.i) { const l=q.linhas[i], pai=D.porId.get(l.de), r=M.passoPorEmissao(D,pai,l.tipo==="ti"?"gama":l.tipo); tc(!Pm.corrigirDetetive(D,q,i).certo && r.mat.ok && r.fis.ok && r.A===l.filho.A && r.Z===l.filho.Z, `detetive: a equação ${i+1} é mesmo certa (${l.de} ${l.tipo})`); }
      const fecha = L.pai.A === L.filho.A + (L.tipo==="alfa"?4:0) && L.pai.Z === L.filho.Z + ({alfa:2,betaMenos:-1,betaMais:1,captura:0,ti:0})[L.tipo] + (L.tipo==="captura"?1:0);
      if (e.cat==="massa"||e.cat==="atomico"||e.cat==="emissao") tc(!fecha, `detetive ${e.cat}: a equação errada não fecha`);
      if (e.cat==="identificacao") tc(fecha && L.filho.simbolo!==simbolo(L.filho.Z), "detetive: símbolo trocado com conta certa");
      if (e.cat==="fisica") { const r=M.passoPorEmissao(D,D.porId.get(L.de),L.tipo); tc(fecha && r.mat.ok && !r.fis.ok, "detetive física: a conta fecha e a base não confirma"); }
      tc(!["fisica"].includes(e.cat) || ["avancado","especialista"].includes(nivel), "detetive: erro de física só nos níveis altos");
    }
    if (modo==="emissao") { tc(Pm.corrigirEmissao(D,q,Pm.tipoCarta(q.tipo)).certo, `emissao certa ${q.de}->${q.para}`); for (const o of q.opcoes.filter(o=>o!==Pm.tipoCarta(q.tipo))) { const r=Pm.corrigirEmissao(D,q,o); tc(!r.certo && r.cat, `emissao errada tem categoria ${o}`);} }
    if (modo==="final"||modo==="inicial") { const alvo = modo==="final"?b:a; tc(Pm.corrigirNucleo(D,q,{A:alvo.A,Z:alvo.Z,s:alvo.simbolo}).certo, `${modo} certo ${q.de}->${q.para}`);
      const r1=Pm.corrigirNucleo(D,q,{A:alvo.A+1,Z:alvo.Z,s:alvo.simbolo}); tc(!r1.certo&&["massa","calculo"].includes(r1.cat), `${modo} A errado → ${r1.cat}`);
      if (q.tipo!=="ti") { const r2=Pm.corrigirNucleo(D,q,{A:alvo.A,Z:alvo.Z+3,s:simbolo(alvo.Z+3)}); tc(!r2.certo&&["atomico","carga"].includes(r2.cat), `${modo} Z errado → ${r2.cat}`); }
      const r3=Pm.corrigirNucleo(D,q,{A:alvo.A,Z:alvo.Z,s:"Xx"}); tc(!r3.certo&&r3.cat==="identificacao", `${modo} símbolo errado`); }
    if (modo==="serie") { const k=q.passos.reduce((s,x)=>(s[x]=(s[x]||0)+1,s),{}); tc(Pm.corrigirSerie(D,q,{alfa:k.alfa||0,betaMenos:k.betaMenos||0,gama:"indeterminado"}).certo, `serie certa ${q.de}->${q.para} ${JSON.stringify(k)}`);
      const r=Pm.corrigirSerie(D,q,{alfa:(k.alfa||0)+1,betaMenos:k.betaMenos||0,gama:"indeterminado"}); tc(!r.certo && r.cat==="massa", "serie α errado → massa "+r.cat); }
    if (modo==="perdida") { tc(q.opcoes.length===4 && q.opcoes.includes(q.ids[q.falta]) && new Set(q.opcoes).size===4, `perdida 4 opções ${q.opcoes}`); tc(Pm.corrigirPerdida(D,q,q.ids[q.falta]).certo,"perdida certa"); for (const o of q.opcoes.filter(o=>o!==q.ids[q.falta])) tc(!Pm.corrigirPerdida(D,q,o).certo,"perdida errada"); tc(q.falta>0&&q.falta<q.ids.length-1,"falta no meio"); }
    if (modo==="cadeia"||modo==="aprender") { let E={cur:q.de, fim:q.para}, feitos=[];
      for (let i=0;i<q.passos.length;i++){ const r=Pm.jogarCarta(D,E,Pm.tipoCarta(q.passos[i])); tc(r.ok, `cadeia passo ${i} ${E.cur} ${q.passos[i]}: ${r.texto}`); if(!r.ok) break; feitos.push(r.passo); E.cur=r.passo.para; }
      tc(E.cur===q.para, `cadeia chega ao fim ${q.de}->${q.para}`); const c=Pm.conservacao(D,q.de,feitos); tc(c.ok, "conservação "+c.texto);
      const cur=D.porId.get(q.de); if (!(cur.modos||[]).some(m=>m.tipo==="ti")) { const r=Pm.jogarCarta(D,{cur:q.de,fim:q.para},"gama"); tc(!r.ok&&r.cat==="gama","γ sem TI → gama"); } }
  }
  const s1=Pm.sugerirNivel([{certo:true,erros:0,ajudas:0},{certo:true,erros:0,ajudas:0},{certo:true,erros:0,ajudas:0}],"basico"); tc(s1&&s1.para==="intermediario","sobe nível");
  const s2=Pm.sugerirNivel([{certo:false,erros:2,ajudas:1},{certo:true,erros:3,ajudas:0},{certo:false,erros:2,ajudas:0}],"basico"); tc(s2&&s2.para==="iniciante","desce nível");
  tc(Pm.pontos("aprender",3,3)===0 && Pm.pontos("serie",0,0)===10 && Pm.pontos("serie",9,9)===2, "pontos");
  const pa = D.porId.get("pa-234m"); tc((pa.modos||[]).some(m=>m.tipo==="ti"),"pa-234m tem TI"); const rg=Pm.jogarCarta(D,{cur:"pa-234m",fim:"pa-234"},"gama"); tc(rg.ok,"γ da TI no Pa-234m: "+rg.texto);
}

/* 5. Construtor Nuclear (V3.0): validação dupla, intermediários, ramificações, histórico e exportação */
{
  const M = await import("../js/construtor-motor.js"), tc = t;
  const u = M.passoPorEmissao(D, N("u-238"), "alfa"); tc(u.para === "th-234" && u.mat.ok && u.fis.ok && u.pct === 100, "U-238 + α → Th-234 documentada");
  const nb = M.passoPorEmissao(D, N("u-238"), "betaMenos"); tc(nb.mat.ok && !nb.fis.ok && nb.fis.texto.startsWith(M.NAO_CONFIRMADA), "U-238 + β⁻: a conta fecha, mas a transição não é confirmada");
  tc(M.passoPorEmissao(D, N("th-234"), "betaMenos").para === "pa-234m", "Th-234 + β⁻ dá o Pa-234m registrado na base");
  const ti = M.passoPorEmissao(D, N("pa-234m"), "gama"); tc(ti.para === "pa-234" && ti.fis.ok && ti.A === 234 && ti.Z === 91, "γ da TI: Pa-234m → Pa-234, A e Z iguais");
  const gg = M.passoPorEmissao(D, N("u-238"), "gama"); tc(gg.mat.ok && !gg.fis.ok && gg.para === "u-238", "γ no estado fundamental: não confirmada");
  const pb = M.passoPorEmissao(D, N("pb-206"), "alfa"); tc(pb.mat.ok && pb.fis.status === "estavel", "núcleo estável não decai na base");
  const k40 = M.passoPorEmissao(D, N("k-40"), "captura"); tc(k40.fis.ok && !M.daBase(D, M.nucleo(D, 40, 18)) && k40.eq.includes("⁰₋₁e"), "K-40 + CE: documentada, produto fora da base, elétron à esquerda");
  tc(M.passoPorEmissao(D, N("k-40"), "betaMais").fis.ok, "K-40 β⁺ aceito pelo modo CE/β⁺ da fonte");
  tc(!M.passoPorEmissao(D, N("u-238"), "captura").fis.ok, "U-238 + CE: não confirmada");
  const fora = M.passoPorEmissao(D, M.nucleo(D, 202, 80), "alfa"); tc(fora.fis.status === "fora" && fora.fis.texto.includes(M.NAO_CONFIRMADA), "núcleo fora da base: não confirmada, sem inventar dados");
  for (const tp of M.EMISSOES) for (const n of B.filter(x => !x.estavel)) { const r = M.passoPorEmissao(D, n, tp); if (!r.erro) tc(r.mat.ok, `conta fecha sempre que o produto é calculado: ${n.id} ${tp}`); }
  /* toda transição documentada da base é reconhecida pelo construtor */
  for (const n of B) for (const m of n.modos || []) { if (m.tipo === "captura" && /β⁺/.test(m.rotulo) && !/CE/.test(m.rotulo)) continue; const tp = m.tipo === "ti" ? "gama" : m.tipo, r = M.passoPorEmissao(D, n, tp); tc(r.fis.ok && (!m.produto || r.para === m.produto), `modo da base reconhecido: ${n.id} ${m.tipo}`); }
  const mi = M.passoPorNuclideo(D, N("rn-222"), N("po-218")); tc(mi.tipo === "alfa" && mi.fis.ok, "intermediário: Rn-222 → Po-218 descobre α");
  const mx = M.passoPorNuclideo(D, N("u-238"), N("pb-206")); tc(mx.erro && mx.documentado && mx.balanco.includes("8 α e 6 β⁻"), "intermediário longe: recusa e oferece o caminho documentado");
  tc(M.conferirPrevisao(N("u-238"), "alfa", 234, 90).certo && !M.conferirPrevisao(N("u-238"), "alfa", 234, 92).certo && M.conferirPrevisao(N("u-238"), "alfa", 234, 92).texto.includes("Z"), "previsão do produto");
  for (const s of D.series) { const d = M.caminhoDocumentado(D, s.inicio, s.fim), cam = { nome: "c", inicio: s.inicio, passos: d.passos }, r = M.resumo(D, cam);
    tc(r.fim.id === s.fim && r.tudoDoc && r.mat && r.conservacao.ok && Math.abs(r.prob - d.prob) < 1e-12, `série ${s.id} montada pela base: documentada, conservada e com probabilidade`); }
  const c1 = { nome: "A", inicio: "bi-212", passos: [M.passoPorEmissao(D, N("bi-212"), "alfa"), M.passoPorEmissao(D, N("tl-208"), "betaMenos")] };
  const c2 = { nome: "B", inicio: "bi-212", passos: [M.passoPorEmissao(D, N("bi-212"), "betaMenos"), M.passoPorEmissao(D, N("po-212"), "alfa")] };
  const cmp = M.comparar(D, [c1, c2]); tc(cmp.mesmoIni && cmp.mesmoFim && cmp.mesmaConta && cmp.linhas.every(l => l.fim.id === "pb-208" && l.tudoDoc), "ramificação do Bi-212: os dois caminhos chegam ao Pb-208 com 1 α e 1 β⁻");
  tc(Math.abs(cmp.linhas[0].prob + cmp.linhas[1].prob - 1) < 0.001, "as duas ramificações do Bi-212 somam 100 %");
  const H = M.historico({ x: 1 }); H.fazer({ x: 2 }); H.fazer({ x: 3 }); tc(H.desfazer().x === 2 && H.desfazer().x === 1 && !H.podeDesfazer && H.refazer().x === 2, "desfazer e refazer");
  H.fazer({ x: 9 }); tc(!H.podeRefazer && H.atual.x === 9, "nova ação apaga o refazer");
  const cons = { nome: "Teste", caminhos: [c1, c2], ativo: 0 }, txt = M.exportarTexto(D, cons);
  tc(txt.includes("== A: Bismuto-212 → Chumbo-208") && txt.includes("== B") && txt.includes("Matemática: fecha") && txt.includes("Física: Documentada"), "exportação em texto");
  const imp = M.importar(D, M.exportarJSON(cons)); tc(!imp.erro && imp.caminhos.length === 2 && imp.caminhos[1].passos[1].para === "pb-208", "JSON exportado abre de novo");
  tc(M.importar(D, "{").erro && M.importar(D, '{"app":"outro"}').erro && M.importar(D, JSON.stringify({ app: "radiolab", tipo: "construcao", caminhos: [{ inicio: "xx-1", passos: [] }] })).erro, "importar recusa arquivo inválido");
  const falso = JSON.stringify({ app: "radiolab", tipo: "construcao", caminhos: [{ nome: "f", inicio: "u-238", passos: [{ tipo: "alfa", fis: { ok: true }, A: 1, Z: 1 }] }] });
  const fi = M.importar(D, falso); tc(fi.caminhos[0].passos[0].para === "th-234" && fi.caminhos[0].passos[0].A === 234, "importar refaz os passos pela base (não confia no arquivo)");
}

/* 6. Jornada Nuclear (V4.0): 10 mundos, 60 unidades, oito passos, blocos, questões, marcadores, Biblioteca e Cientistas */
{
  globalThis.location ??= { href: "http://localhost/particulasradioativas/index.html" };
  const J = await import("../js/jornada/indice.js"), Bl = await import("../js/blocos.js"), Bi = await import("../js/biblioteca.js"), Ci = await import("../js/cientistas.js");
  const tj = (c, n, x = "") => t(`Jornada: ${n}`, c, x);
  D.porId = por;
  tj(J.MUNDOS.length === 10 && J.UNIDADES.length === 60, "10 mundos e 60 unidades");
  tj(J.MUNDOS.every(m => J.daMundo(m.n).length === 6), "6 unidades em cada mundo");
  tj(new Set(J.UNIDADES.map(u => u.id)).size === 60, "ids das unidades sem repetição");
  const TIPOS = ["txt", "lista", "obj", "tab", "eq", "ex", "curio", "alerta", "prof", "cards", "mapa", "linha", "nuc", "serie", "3d", "link", ...Bl.ATIVIDADES];
  const ROTAS = ["inicio", "nuclideos", "nuclideo", "series", "universo", "jogar", "cartas", "regras", "construtor", "jornada", "unidade", "biblioteca", "cientistas", "sobre"];
  const appTxt = fs.readFileSync(path.join(RAIZ, "js/app.js"), "utf8");
  tj(["jornada", "unidade", "biblioteca", "cientistas"].every(r => appTxt.includes(`${r}: "${r}"`)) && appTxt.includes('r: "jornada", rs: "jornada unidade"'), "rotas e menu da V4.0 no app");
  const series = new Set(D.series.map(s => s.id)), nTermos = new Set();
  for (const m of J.MUNDOS) {
    const mod = (await import(`../js/jornada/m${m.n}.js`)).default;
    for (const u of J.daMundo(m.n)) {
      const U = mod[u.id], q = `${u.id}:`;
      if (!U) { tj(false, `${q} conteúdo existe`); continue; }
      tj(U.d && U.d.x && U.d.q && U.d.r && Array.isArray(U.d.op) && U.d.op.length >= 2, `${q} passo Despertar completo (situação, palpite, retomada)`);
      tj(Array.isArray(U.o) && U.o.length >= 2, `${q} objetivos`);
      for (const k of ["e", "v", "i", "x", "a"]) tj(Array.isArray(U[k]) && U[k].length >= 1, `${q} passo ${k} com blocos`);
      tj(typeof U.c === "string" && U.c.length > 20, `${q} curiosidade`);
      tj([...U.i, ...U.x].some(b => Bl.ATIVIDADES.includes(b.b)), `${q} pelo menos uma atividade conferida (Investigar ou Experimentar)`);
      for (const nv of [0, 1, 2, 3]) tj((U.q || []).filter(x => Bl.vale(x, nv)).length >= 3, `${q} 3 questões ou mais no nível ${nv}`);
      tj((U.q || []).every(x => Array.isArray(x.op) && x.op.length >= 2 && Number.isInteger(x.c) && x.c >= 0 && x.c < x.op.length && x.ex), `${q} questões com gabarito válido e explicação`);
      tj((U.q || []).every(x => new Set(x.op).size === x.op.length), `${q} alternativas sem repetição`);
      tj(Array.isArray(U.k) && U.k.length >= 2, `${q} ideias principais`);
      tj(Array.isArray(U.g) && U.g.length >= 1 && U.g.every(x => x.length === 2 && x[0] && x[1]), `${q} glossário`);
      U.g.forEach(([x]) => nTermos.add(x.toLowerCase()));
      tj(Array.isArray(U.ref) && U.ref.length >= 1 && U.ref.every(r => J.REFS[r]), `${q} referências conhecidas`, JSON.stringify(U.ref));
      const ids = Bl.marcadores(JSON.stringify(U)), faltam = ids.filter(id => !por.has(id));
      tj(!faltam.length, `${q} todo marcador [[...]] aponta para um nuclídeo da base`, faltam.join(", "));
      tj(!/\[\[[a-zA-Z]+:/.test(Bl.marcar(D, JSON.stringify(U))), `${q} nenhum marcador mal escrito`, (Bl.marcar(D, JSON.stringify(U)).match(/\[\[[a-zA-Z]+:[^\]]*\]\]/g) || []).join(" "));
      for (const b of [...U.e, ...U.v, ...U.i, ...U.x, ...U.a]) {
        const r = `${q} bloco ${b.b}`;
        tj(TIPOS.includes(b.b), `${r}: tipo conhecido`);
        if (b.b === "nuc") tj(por.has(b.id), `${r}: nuclídeo existe`);
        if (b.b === "serie") tj(series.has(b.sid), `${r}: série existe`);
        if (b.b === "3d") tj(["nucleo", "serie", "carta"].includes(b.cena) && (b.cena !== "nucleo" || b.id.split(",").every(k => por.has(k))) && (b.cena !== "serie" || series.has(b.sid)), `${r}: cena válida`);
        if (b.b === "link") tj(/^#\/[a-z]+/.test(b.href) && ROTAS.includes(b.href.slice(2).split("/")[0]), `${r}: link para uma rota que existe`, b.href);
        if (b.b === "anz") tj(b.ids.every(k => por.has(k)), `${r}: nuclídeos existem`);
        if (b.b === "emitir") tj(por.has(b.id) && PROCESSOS[b.em] && !emitir(por.get(b.id), b.em).erro, `${r}: emissão possível`);
        if (b.b === "balanco") tj(por.has(b.de) && por.has(b.para) && balanco(N(b.de), N(b.para)).ok, `${r}: o balanço fecha`, `${b.de} → ${b.para}`);
        if (b.b === "classif") tj(b.cats.length >= 2 && b.l.length >= 2 && b.l.every(x => Number.isInteger(x[1]) && x[1] >= 0 && x[1] < b.cats.length), `${r}: categorias válidas`);
        if (b.b === "ordenar") tj(b.l.length >= 3 && new Set(b.l).size === b.l.length, `${r}: itens para ordenar`);
        if (b.b === "calc") tj(Number.isFinite(b.r) && b.p && b.ex, `${r}: resposta numérica e explicação`);
        if (b.b === "tab") tj(b.l.every(l => l.length === b.cab.length), `${r}: linhas com o número de colunas do cabeçalho`);
      }
    }
  }
  /* respostas conferidas por conta, nas atividades de cálculo que dependem da base */
  const mv = id => N(id).meiaVida.segundos;
  tj(Math.abs(mv("i-131") / 86400 - 8.0252) < 0.01 && Math.abs(mv("co-60") / 86400 / 365.25 - 5.27) < 0.01 && Math.abs(mv("cs-137") / 86400 / 365.25 - 30.08) < 0.05, "meias-vidas usadas nas contas (I-131, Co-60, Cs-137) batem com a base");
  tj(balanco(N("u-238"), N("rn-222")).alfa === 4 && balanco(N("u-238"), N("rn-222")).betaMenos === 2, "U-238 → Rn-222: 4 α e 2 β⁻ (texto do Mundo 6)");
  const gl = await Bi.glossario();
  tj(gl.length >= 100 && gl.length === nTermos.size, `glossário da Biblioteca reúne os ${nTermos.size} termos sem repetir`, String(gl.length));
  tj(gl.every((x, i) => i === 0 || gl[i - 1].t.localeCompare(x.t, "pt-BR") <= 0), "glossário em ordem alfabética");
  tj(Ci.CIENTISTAS.length >= 12 && Ci.CIENTISTAS.every(c => c.nome && c.vida && c.resumo && c.contrib.length && c.contexto && c.curio && c.marcos.length && c.ref.every(r => J.REFS[r])), "12 fichas de cientistas completas");
  tj(Ci.CIENTISTAS.every(c => c.un.every(id => J.UNIDADES.some(u => u.id === id))), "fichas ligam a unidades que existem");
  tj(Ci.CIENTISTAS.filter(c => c.foto).every(c => c.credito && fs.existsSync(path.join(RAIZ, c.foto))), "retratos existem e têm crédito");
  tj(Ci.DESCOBERTAS.length >= 8 && Ci.DESCOBERTAS.every(([, id]) => Ci.CIENTISTAS.some(c => c.id === id)), "o jogo tem 8 rodadas ou mais, com respostas válidas");
  const sw = fs.readFileSync(path.join(RAIZ, "sw.js"), "utf8");
  tj(["blocos", "unidade", "jornada", "biblioteca", "cientistas", "jornada/indice", ...J.MUNDOS.map(m => `jornada/m${m.n}`)].every(m => sw.includes(`"${m}"`)), "módulos da V4.0 guardados para usar sem internet");
}

/* 7. V5.0: modelos 3D, Estúdio 3D e divulgação */
{
  globalThis.location ??= { href: "http://localhost/", search: "", hash: "", pathname: "/" };
  const tv = (c, n, x = "") => t(`V5.0 · ${n}`, c, x), ler = f => fs.readFileSync(path.join(RAIZ, f), "utf8");
  const Dv = await import("../js/divulgar.js"), Mo = await import("../js/modelos.js");
  const appTxt = ler("js/app.js"), sw = ler("sw.js");
  tv(appTxt.includes('modelos: "modelos"') && appTxt.includes('divulgar: "divulgar"'), "rotas Modelos 3D e Divulgação no app");
  tv(appTxt.includes('{ t: "Divulgação", r: "divulgar", admin: true }'), "Divulgação só aparece no menu para o administrador");
  tv(appTxt.includes('r: "modelos/comparar"') && !appTxt.includes('v: "V5.0"'), "Comparar tem página e nenhum item do menu espera a V5.0");
  tv(["modelos", "divulgar"].every(m => sw.includes(`"${m}"`)) && sw.includes('"../zip.js?v=1"') && sw.includes('"../3d/botao.js?v=1"'), "módulos da V5.0 guardados para usar sem internet");
  tv(Mo.ESTILOS.map(e => e[0]).join() === "esferas,esquema,transf,antesdepois", "os quatro estilos da seção 18");
  const opc = Mo.opcoesNuclideos({ ...D, porId: por }, "u-238"), vistos = opc.match(/value="[^"]+"/g) || [];
  tv(vistos.length === B.length && new Set(vistos).size === B.length, "o seletor de núcleos traz os 76, sem repetir", String(vistos.length));
  const cenas = ler("js/cenas3d.js");
  for (const f of ["nucleoGrupo", "cTransformacao", "cComparar", "cMascote"]) tv(cenas.includes(`export function ${f}(`), `cena ${f} existe`);
  tv(cenas.includes("O elétron não estava guardado no núcleo") && cenas.includes("elétron criado agora"), "β⁻ não mostra o elétron guardado no núcleo (seção 18)");
  tv(cenas.includes("A e Z não mudam"), "γ mostrada sem mudar A e Z");
  tv(/Modelo didático/.test(cenas) && ler("js/modelos.js").includes("representações didáticas"), "aviso de modelo didático na cena e na página");
  const palco = ler("js/palco3d.js");
  tv(palco.includes("ctl.enablePan = true") && palco.includes('data-c="centro"'), "translação e botão Centralizar no palco");
  for (const k of ["play", "ini", "quadro", "vel", "tela", "ra", "rv", "d2"]) tv(palco.includes(`data-c="${k}"`), `controle ${k} no palco`);
  /* divulgação */
  tv(JSON.stringify(Object.values(Dv.FORMATOS).map(f => [f[0], f[1]])) === "[[1920,1080],[1080,1920],[1080,1080]]", "formatos da seção 44");
  tv(Dv.CREDITOS.includes("Ayrton Matheus da Silva Nascimento (2025)") && Dv.CREDITOS.includes("GEPTEC/IFAL") && Dv.FONTE.includes("IAEA"), "créditos, instituição e fonte dos dados nas imagens");
  for (const s of D.series) {
    const { ids } = Dv.passosDaSerie({ ...D, porId: por }, s.id);
    tv(ids[0] === s.inicio && ids[ids.length - 1] === s.fim, `carrossel de ${s.id} vai do início ao fim`, ids.join(">"));
    tv(ids.slice(0, -1).every((id, i) => (N(id).modos || []).some(m => m.produto === ids[i + 1])), `carrossel de ${s.id}: cada passo é transição da base`);
  }
  const dv = ler("js/divulgar.js");
  tv(dv.includes("Esta página é só para o administrador"), "Divulgação recusa quem não é administrador");
  /* Estúdio 3D */
  const cena = fs.readFileSync(path.join(RAIZ, "../3d/js/cena.js"), "utf8"), est = fs.readFileSync(path.join(RAIZ, "../3d/js/estudio.js"), "utf8"), php = fs.readFileSync(path.join(RAIZ, "../api/estudio3d.php"), "utf8");
  tv(/texto: letreiro, nucleo \}/.test(cena) && cena.includes("export function nucleo("), "o Estúdio 3D monta o tipo núcleo");
  tv(est.includes('["nucleo", "Núcleos"]') && est.includes("particulasradioativas/dados/nuclideos.json"), "aba Núcleos do Estúdio lê a base do RadioLab");
  tv(php.includes("'texto', 'nucleo']"), "o servidor do Estúdio aceita o tipo núcleo");
  const usos = [];
  for (const f of ["3d/js/estudio.js", "3d/js/ver.js", "dominoinorganico/sw.js", "ludodasligacoesquimicas/sw.js", "vidrariasequipamentos/js/atualizar3d.js", "vidrariasequipamentos/js/modelos3d.js", "vidrariasequipamentos/sw.js"]) usos.push(...(fs.readFileSync(path.join(RAIZ, "..", f), "utf8").match(/cena\.js\?v=[^"'`]+/g) || []));
  tv(usos.length === 7 && new Set(usos).size === 1, "a cena do Estúdio tem um carimbo só em todo o site", [...new Set(usos)].join(" "));
  tv(ler("index.html").includes('3d/botao.js?v=1" data-p="radiolab"'), "faixa do Estúdio 3D no RadioLab");
  const aud = new Map(REQUISITOS.map(r => [r.cod, r]));
  tv(["R25", "R34", "R52"].every(id => aud.get(id) && aud.get(id).status === "Em testes"), "R25, R34 e R52 em testes na auditoria");
}

/* 8. V6.0: RadioLab RA, cartões de RA e Universo Nuclear VR */
{
  globalThis.location ??= { href: "http://localhost/", search: "", hash: "", pathname: "/" };
  const tv = (c, n, x = "") => t(`V6.0 · ${n}`, c, x), ler = f => fs.readFileSync(path.join(RAIZ, f), "utf8"), Dp = { ...D, porId: por };
  const Co = await import("../js/codigos.js"), Cr = await import("../js/cartoesra.js"), Le = await import("../js/leitorra.js");
  /* os marcadores: únicos, permanentes e longe de todos os outros do portal */
  tv(Co.CODIGOS.length === 100 && new Set(Co.CODIGOS).size === 100 && Co.BITS === 36, "100 marcadores 6 × 6, todos diferentes");
  tv(Co.ORDEM.length === 82 && new Set(Co.ORDEM).size === 82, "82 marcadores em uso, sem repetição");
  tv(B.every(n => Co.ORDEM.includes(n.id)) && Object.keys(Le.EMISSAO).every(e => Co.ORDEM.includes("em:" + e)), "todo núcleo da base e as seis emissões têm marcador");
  tv(Co.ORDEM.slice(0, 6).join() === "em:alfa,em:betaMenos,em:gama,em:betaMais,em:captura,em:ti" && Co.codigoDe("u-238") === "RL-07", "ordem fixa dos marcadores (RL-00 a RL-05 são as emissões; U-238 é RL-07)");
  const bits = v => BigInt(v).toString(2).padStart(36, "0"), giro = s => { let o = ""; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) o += s[(5 - c) * 6 + r]; return o; }, giros = s => [s, giro(s), giro(giro(s)), giro(giro(giro(s)))];
  const dist = (a, b) => { let n = 0; for (let i = 0; i < 36; i++) if (a[i] !== b[i]) n++; return n; };
  const aru = ler("../geometriamolecular/vendor/aruco/aruco.js"), bl = aru.slice(aru.indexOf("ARUCO_MIP_36h12")), comum = bl.slice(bl.indexOf("codeList: [") + 11, bl.indexOf("]")).split(",").map(s => s.trim());
  const hex = f => [...ler(f).matchAll(/"(0x[0-9a-f]+)"/g)].map(m => m[1]);
  const outros = [...comum, ...hex("../nomenclaturasoxigenadas/js/lab/codigos.js"), ...hex("../azonomes/js/lab/codigos.js"), ...hex("../ludodasligacoesquimicas/js/codigos.js")].map(bits), nossos = Co.CODIGOS.map(bits);
  let minG = 99, minN = 99, minO = 99;
  nossos.forEach((s, i) => { const g = giros(s); g.slice(1).forEach(x => { minG = Math.min(minG, dist(x, s)); }); nossos.forEach((o, j) => { if (j !== i) g.forEach(x => { minN = Math.min(minN, dist(x, o)); }); }); outros.forEach(o => g.forEach(x => { minO = Math.min(minO, dist(x, o)); })); });
  tv(outros.length >= 500, "compara com os marcadores do dicionário, do OxiNomes, dos Azo e do Ludo", String(outros.length));
  tv(minG >= 10 && minN >= 10 && minO >= 9, "nenhum marcador passa por outro (o leitor aceita até 4 erros)", `giro ${minG}, nossos ${minN}, outros ${minO}`);
  /* duas cartas: núcleo + emissão */
  const Cfalso = { produtoDe(D2, n, m){ if (m.produto && por.has(m.produto)) return por.get(m.produto); const p = PROCESSOS[m.tipo]; const A = n.A + p.dA, Z = n.Z + p.dZ; return { id: "x", nome: `${simbolo(Z)}-${A}`, A, Z }; } };
  const tr = (id, em) => Le.transformar(Dp, Cfalso, por.get(id), em);
  tv(tr("u-238", "alfa").produto && tr("u-238", "alfa").produto.id === "th-234", "U-238 + α → Th-234");
  tv(tr("th-234", "betaMenos").produto && tr("th-234", "betaMenos").produto.id === "pa-234m", "Th-234 + β⁻ → Pa-234m (C8)");
  tv(!tr("u-238", "betaMenos").produto && /não decai por β⁻/.test(tr("u-238", "betaMenos").texto), "U-238 + β⁻ é recusado, com os modos da base");
  tv(tr("f-18", "betaMais").produto && tr("f-18", "betaMais").produto.Z === 8 && /CE\/β⁺/.test(tr("f-18", "betaMais").texto), "F-18 + β⁺ → O-18 (modo CE/β⁺ da base)");
  tv(!tr("pb-206", "alfa").produto && /estável/.test(tr("pb-206", "alfa").texto), "núcleo estável não emite");
  tv(!tr("u-238", "gama").produto && /não muda A nem Z/.test(tr("u-238", "gama").texto), "γ não transforma o núcleo");
  tv(tr("pa-234m", "ti").produto && tr("pa-234m", "ti").produto.id === "pa-234", "Pa-234m + TI → Pa-234");
  tv(/elétron e o antineutrino são criados nesse momento/.test(Le.EMISSAO.betaMenos.txt), "β⁻: o elétron é criado no decaimento, não estava no núcleo");
  /* os cartões e os QR Codes: só rotas reais */
  const app = ler("js/app.js"), rotasApp = [...app.match(/const ROTAS = \{([^}]*)\}/)[1].matchAll(/(\w+):/g)].map(m => m[1]);
  const todos = Cr.cartoes(Dp); tv(todos.length === 82, "82 cartões (6 emissões e 76 núcleos)");
  const SALAS_IDS = [...ler("js/salas.js").matchAll(/\{ id: "([a-z]+)", nome:/g)].map(m => m[1]);
  const rotaOk = r => { const [p, a, b] = r.split("/"); if (!rotasApp.includes(p)) return false; if (p === "nuclideo" || p === "ra") return !a || por.has(a); if (p === "modelos") return por.has(a) && ["esferas", "transf"].includes(b) && (b !== "transf" || (por.get(a).modos || []).length > 0); if (p === "universo") return a === "sala" && SALAS_IDS.includes(b); return false; };
  const ruins = todos.flatMap(c => Object.values(Cr.rotas(Dp, c)).filter(r => !rotaOk(r)).map(r => c.id + "→" + r));
  tv(!ruins.length, "todos os QR Codes (conceito, RA e RV) apontam para rotas reais", ruins.slice(0, 4).join(" "));
  tv(todos.every(c => (Cr.desafio(Dp, c) || "").length > 20), "todo cartão tem um desafio no verso");
  tv(Cr.VERSOES.map(v => v[0]).join() === "normal,economica,contraste,ampliada", "versões normal, econômica, alto contraste e letras ampliadas");
  const pg = n => Cr.paginar([...Array(10)].map((_, i) => ({ f: "f" + i, v: "v" + i })), n, true);
  tv(pg(1).length === 20 && pg(4).length === 6 && pg(9).length === 4 && pg(9)[0].length === 9, "PDF com 1, 4 ou 9 cartões por folha, com verso");
  const p4 = pg(4); tv(p4[1][0].x === p4[0][1].x && p4[1][1].x === p4[0][0].x, "o verso vem espelhado, para casar com a frente");
  tv(/Ayrton Matheus da Silva Nascimento \(2025\)/.test(Cr.CREDITO), "créditos de autoria no verso");
  const cr = ler("js/cartoesra.js"); tv(["image/svg+xml", "montarZip", "montarPDF", "GEPTEC, IFAL Campus Batalha", "Página conceitual"].every(s => cr.includes(s)), "SVG, ZIP, PDF, instituição e QR da página conceitual");
  /* Universo Nuclear VR */
  tv(SALAS_IDS.join() === "museu,cientistas,nucleo,emissoes,series,laboratorio,meiavida,aplicacoes", "as oito salas do Universo Nuclear VR", SALAS_IDS.join());
  const sal = ler("js/salas.js"), pal = ler("js/palco3d.js"), uni = ler("js/universo.js");
  tv(["Sentado, sem deslocamento", "🎯 Mira", "imOpcoes", "intersectObjects(pontos", "◀ Ponto anterior", "Próximo ponto ▶", "sala-2d"].every(s => sal.includes(s)), "pontos, mira, modo sentado, botões e lista 2D");
  tv(pal.includes("item.imOpcoes") && pal.includes("com-mira") && pal.includes("get camera()") && pal.includes("✕ Sair"), "o palco leva os botões da sala e a mira para a tela imersiva, com ✕ Sair");
  tv(uni.includes('modo === "sala"') && !uni.includes("em desenvolvimento"), "#/universo/sala/<sala> abre a sala; nada de V6.0 por fazer no Universo");
  tv(!/Bário", "Ba", 141|Criptônio/.test(sal) && sal.includes("Hahn e Strassmann observaram que o urânio bombardeado produzia bário"), "a fissão usa só o texto revisado do site");
  /* rotas, menu, sem internet, auditoria */
  tv(rotasApp.includes("ra") && rotasApp.includes("cartoesra") && !app.includes('v: "V6.0"'), "rotas RadioLab RA e Cartões de RA; nenhum item do menu espera a V6.0");
  const sw = ler("sw.js"); tv(["codigos", "leitorra", "ra", "cartoesra", "salas"].every(m => sw.includes(`"${m}"`)) && ["aruco/aruco.js?v=1", "qrcode/qrcode.js", "USDZExporter.js", "fflate.module.js"].every(s => sw.includes(s)), "módulos e bibliotecas da V6.0 guardados para usar sem internet");
  const ra = ler("js/ra.js"); tv(ra.includes('rel = "ar"') && ra.includes("USDZExporter") && ra.includes("Sem câmera ou com uma carta só"), "Quick Look no iPhone e seleção manual equivalente");
  tv(ler("js/leitorra.js").includes("nada é gravado nem enviado") && ra.includes("nada é gravado nem enviado"), "a câmera é processada só no aparelho");
  const aud = new Map(REQUISITOS.map(r => [r.cod, r]));
  tv(["R26", "R27", "R28"].every(id => aud.get(id) && aud.get(id).status === "Em testes"), "R26, R27 e R28 em testes na auditoria");
}

/* 9. V7.0: Laboratório Virtual, meia-vida, investigações, Mundo Real e caderno */
{
  const tv = (c, n, x = "") => t(`V7.0 · ${n}`, c, x), ler = f => fs.readFileSync(path.join(RAIZ, f), "utf8"), Dp = { ...D, porId: por };
  const MV = await import("../js/lab/mv.js"), Ex = await import("../js/lab/experimentos.js"), Iv = await import("../js/lab/investigacoes.js");
  const Mu = await import("../js/lab/mundoreal.js"), Dm = await import("../js/desafiomv.js"), Bl = await import("../js/blocos.js"), Ji = await import("../js/jornada/indice.js");
  const perto = (a, b, e = 1e-9) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b));
  /* fórmulas */
  tv(perto(MV.teorico(1000, 16, 8), 250) && perto(MV.teorico(800, 3.7, 2.1), MV.teoricoExp(800, 3.7, 2.1)), "N = N₀(1/2)^(t/T½) e N = N₀e^(−λt) dão o mesmo valor");
  tv(perto(MV.lambda(10), Math.LN2 / 10) && perto(MV.vidaMedia(10), 10 / Math.LN2), "λ = ln 2 / T½ e vida média = T½ / ln 2");
  tv(perto(MV.tempoParaFracao(0.125, 5), 15) && perto(MV.fracao(10, 5), 0.25), "tempo para uma fração e fração depois de um tempo");
  tv(perto(MV.atividade(100, 1e6), Math.LN2 / 100 * 1e6), "atividade A = λN em becquerel");
  tv(MV.MEIA_VIDA_DADO > 3.7 && MV.MEIA_VIDA_DADO < 3.9, "meia-vida dos dados ≈ 3,8 lançamentos", MV.MEIA_VIDA_DADO);
  tv(perto(MV.paraSegundos(1, "a"), 31556925.974592) && MV.UNIDADES.length >= 6, "unidades de tempo, com o ano da base");
  tv(MV.num(1234.5, 1) === "1.234,5" && /× ?10/.test(MV.num(3e9)), "números em português e notação científica", MV.num(1234.5, 1) + " " + MV.num(3e9));
  /* simulação */
  const s1 = MV.simular({ N0: 1000, T: 1, tMax: 5, seed: 3 }), s2 = MV.simular({ N0: 1000, T: 1, tMax: 5, seed: 3 });
  tv(JSON.stringify(s1) === JSON.stringify(s2) && s1.every((p, i) => !i || p.N <= s1[i - 1].N) && s1.every(p => Number.isInteger(p.N) && p.N >= 0), "sorteio reprodutível, só diminui e é de núcleos inteiros");
  const rp = MV.repetir({ N0: 10000, T: 1, tMax: 3, rep: 10, seed: 2 });
  tv(rp.runs.length === 10 && Math.abs(rp.mediaFim - 1250) < 60 && rp.minFim <= rp.mediaFim && rp.maxFim >= rp.mediaFim && rp.desvio > 0, "10 repetições: a média fica perto da curva teórica (1250)", rp.mediaFim);
  const est = MV.meiaVidaDosDados(MV.simular({ N0: 10000, T: 2, tMax: 8, passos: 80, seed: 5 }));
  tv(est > 1.85 && est < 2.15, "a meia-vida estimada dos dados fica perto da real (2)", est);
  tv(perto(MV.meiaVidaDosDados(MV.curva(100, 4, 12, 24)), 4, 1e-6), "a meia-vida tirada da curva teórica é exata");
  const d = MV.lancarDados(600, 20, 4); tv(d[0].N === 600 && d.at(-1).N < 60, "dados: 600 dados somem aos poucos");
  /* conteúdo */
  const E = Ex.EXPERIMENTOS, I = Iv.INVESTIGACOES, M = Mu.MUNDO, REFS = { ...Ji.REFS, ...Ex.REFS_LAB };
  const CE = ["id", "t", "sim", "intro", "objetivo", "fund", "hipotese", "variaveis", "proc", "interp", "concl", "q", "refs"];
  tv(E.length === 10 && E.every(x => CE.every(k => x[k]) && x.proc.length >= 3 && x.q.length === 3 && ["ind", "dep", "ctrl"].every(k => x.variaveis[k])), "10 experimentos com as 12 seções e 3 questões", E.filter(x => !CE.every(k => x[k])).map(x => x.id).join());
  const SIM_IDS = [...ler("js/laboratorio.js").match(/const SIMS = \{([\s\S]*?)\n\};/)[1].matchAll(/^  (\w+)\(C/gm)].map(m => m[1]);
  tv(E.every(x => SIM_IDS.includes(x.sim)) && new Set(E.map(x => x.sim)).size === 10, "cada experimento tem a sua simulação", SIM_IDS.join());
  const CI = ["id", "t", "ferr", "problema", "hipotese", "plano", "coleta", "analise", "evidencias", "conclusao", "reflexao", "refs"];
  const FERR = [...ler("js/investigar.js").match(/const FERR = \{([\s\S]*?)\n\};/)[1].matchAll(/^  (\w+)\(C/gm)].map(m => m[1]);
  tv(I.length === 8 && Iv.ETAPAS.length === 9 && I.every(x => CI.every(k => x[k]) && FERR.includes(x.ferr)), "8 investigações nas 9 etapas, cada uma com a sua ferramenta", FERR.join());
  const CM = ["id", "t", "problema", "contexto", "conceitos", "esquema", "caso", "benef", "limites", "etica", "ex", "refs"];
  tv(M.length === 15 && M.every(x => CM.every(k => x[k]) && x.ex.length === 2), "15 módulos do Mundo Real com todas as partes e 2 exercícios", M.filter(x => !CM.every(k => x[k])).map(x => x.id).join());
  const qs = [...E.flatMap(x => x.q), ...M.flatMap(x => x.ex)];
  tv(qs.every(q => q.p && Array.isArray(q.op) && q.op.length >= 3 && new Set(q.op).size === q.op.length && q.c >= 0 && q.c < q.op.length && q.ex), `${qs.length} questões com opções distintas, gabarito e explicação`);
  const refsRuins = [...E, ...I, ...M].flatMap(x => x.refs.filter(r => !REFS[r]).map(r => x.id + ":" + r));
  tv(!refsRuins.length, "toda referência existe", refsRuins.join());
  const txt = JSON.stringify([E, I, M]), marc = Bl.marcadores(txt), semBase = [...new Set(marc.filter(id => !por.has(id)))];
  tv(marc.length > 20 && !semBase.length, `os ${marc.length} marcadores de nuclídeo apontam para a base`, semBase.join());
  const app = ler("js/app.js"), rotasApp = [...app.match(/const ROTAS = \{([^}]*)\}/)[1].matchAll(/(\w+):/g)].map(m => m[1]);
  const idsDe = { laboratorio: E.map(x => x.id), investigar: I.map(x => x.id), mundoreal: M.map(x => x.id) };
  const linkOk = h => { const [r, a] = h.replace(/^#\//, "").split("/"); return rotasApp.includes(r) && (!a || !idsDe[r] || idsDe[r].includes(a)) && (!a || r !== "meiavida" || por.has(a)) && (!a || r !== "nuclideo" || por.has(a)); };
  const lr = M.flatMap(x => (x.links || []).map(l => l[1])).filter(h => !linkOk(h)); tv(!lr.length, "os links do Mundo Real levam a rotas reais", lr.join());
  tv(M.every(x => (!x.calc || (por.has(x.calc.id) && por.get(x.calc.id).meiaVida && MV.UNIDADES.some(u => u.id === x.calc.u))) && (!x.modelo || por.has(x.modelo))), "calculadoras e modelos 3D usam nuclídeos da base");
  tv(M.filter(x => x.historia).length === 1, "um módulo de história, com a linha do tempo");
  /* o jogo: modo Meia-vida e nível Pesquisador */
  tv(Pm.JOGAVEIS.some(m => (m.id || m) === "meiavida") && Pm.NIVEIS.every(n => !n.v) && Pm.NIVEIS.length === 6, "modo Meia-vida e os 6 níveis jogáveis");
  let ruins = 0; for (const nv of Pm.NIVEIS) for (let s = 1; s <= 60; s++) { const q = Dm.gerarMV(Dp, nv.id, s); if (!q || q.op.length !== 4 || new Set(q.op).size !== 4 || q.c < 0 || q.c > 3 || !q.enun || !q.ex || !Dm.corrigirMV(q, q.c).certo || Dm.corrigirMV(q, (q.c + 1) % 4).certo) ruins++; }
  tv(!ruins, "rodadas de meia-vida com 4 opções distintas em todos os níveis (360 sorteios)", ruins);
  tv(Dm.USADOS.every(id => por.has(id) && por.get(id).meiaVida), "o desafio usa só nuclídeos da base com meia-vida");
  const rp2 = Pm.gerar(Dp, "cadeia", { nivel: "pesquisador", seed: 9 }); tv(rp2 && rp2.nivel === "pesquisador", "cadeia no nível Pesquisador");
  /* rotas, menu, sem internet, auditoria */
  tv(["laboratorio", "meiavida", "investigar", "mundoreal", "caderno"].every(r => rotasApp.includes(r) && app.includes(`r: "${r}"`)), "rotas e menu das cinco telas novas");
  tv(!/v: "V7\.0"/.test(app), "nenhum item do menu espera a V7.0");
  const sw = ler("sw.js"); tv(["laboratorio", "meiavida", "investigar", "mundoreal", "caderno", "desafiomv", "lab/mv", "lab/grafico", "lab/caderno", "lab/experimentos", "lab/investigacoes", "lab/mundoreal"].every(m => sw.includes(`"${m}"`)), "as 12 peças novas funcionam sem internet");
  tv(ler("js/lab/grafico.js").includes("dados simulados") && Ex.AVISO.includes("dados simulados"), "os dados simulados vêm marcados");
  const aud = new Map(REQUISITOS.map(r => [r.cod, r]));
  tv(["R24", "R29", "R30", "R31", "R32"].every(id => aud.get(id) && aud.get(id).status === "Em testes"), "R24 e R29 a R32 em testes na auditoria");
}

/* 10. V8.0 (parte A): XP, níveis, estrelas, medalhas, passaporte e certificado */
{
  const tv = (c, n, x = "") => t(`V8.0 · ${n}`, c, x), ler = f => fs.readFileSync(path.join(RAIZ, f), "utf8");
  const X = await import("../js/xp.js"), Ji = await import("../js/jornada/indice.js");
  const tab = { passo: 5, hip: 5, certa: 10, ativ: 10, refl: 15, eq: 20, des: 20, ser: 100, inv: 60, tema: 40, vista: 2, cie: 5 };
  tv(JSON.stringify(X.PONTOS) === JSON.stringify(tab), "a tabela de XP da seção 28");
  tv(X.NIVEIS.map(n => n[0]).join() === "Explorador Atômico,Aprendiz Nuclear,Investigador de Isótopos,Especialista Alfa,Especialista Beta,Explorador Gama,Construtor Nuclear,Mestre das Séries,Cientista Nuclear,Pesquisador RadioLab", "os dez níveis da seção 28, na ordem");
  tv(X.NIVEIS.every((n, i) => !i || n[1] > X.NIVEIS[i - 1][1]) && X.NIVEIS[0][1] === 0, "limiares crescentes, começando em 0");
  tv(X.nivel(0).n === 1 && X.nivel(99).n === 1 && X.nivel(100).n === 2 && X.nivel(999999).n === 10 && X.nivel(999999).prox === null, "nível pelo XP");
  const vazio = { vistas: [], unidades: {}, cq: X.limparConq({}) };
  tv(X.xp(vazio).total === 0 && X.medalhas(vazio).every(m => !m.ok) && X.passaporte(vazio).every(c => !c.ok), "sem atividade: 0 XP, nada conquistado");
  const lixo = X.limparConq({ eq: ["u-238:alfa", "u-238:alfa", "<script>", 5], ser: ["u238", "xx"], bq: Array(2000).fill(0).map((_, i) => "q-" + i), zz: ["a"] });
  tv(lixo.eq.length === 1 && lixo.ser.join() === "u238" && lixo.bq.length === X.CONQ.bq.max && !lixo.zz, "as conquistas vindas de fora são limpas: sem repetição, sem lixo, com teto");
  const u1 = Ji.UNIDADES[0].id, P = { vistas: ["u-238", "c-14"], unidades: { [u1]: { p: [1, 2, 3, 4, 5, 6, 7, 8], q: { 0: 1, 1: 1, 2: 0 }, at: ["a", "b"], h: 1, n: 3, t: "uma reflexão com mais de vinte letras" } },
    cq: X.limparConq({ hip: ["exp:populacao"], exp: ["populacao"], eq: ["u-238:alfa", "th-234:betaMenos"], ser: ["u238"], des: ["cadeia:basico"], inv: ["instaveis"], tema: ["radioterapia"], cie: ["curie"], bq: ["exp-populacao-1"], refl: ["inv:instaveis"] }) };
  const esp = 8 * 5 + 5 + 2 * 10 + 2 * 10 + 15 + 5 + 15 + 10 + 10 + 2 * 20 + 20 + 100 + 60 + 40 + 2 * 2 + 5;
  tv(X.xp(P).total === esp, `o XP soma cada conquista uma vez (${esp})`, X.xp(P).total);
  const P2 = JSON.parse(JSON.stringify(P)); P2.unidades[u1].q = { 0: 0, 1: 0, 2: 0 };
  tv(X.xp(P2).total === esp - 20, "errar numa nova tentativa só deixa de somar; nunca fica negativo");
  tv(JSON.stringify(X.estrelas(P.unidades[u1])) === "[true,false,false]" && X.estrelas(null).every(v => !v), "estrelas: passos, 70 % e tudo certo com reflexão");
  const mp = X.mapa(P); tv(mp.length === 10 && mp.reduce((t, m) => t + m.total, 0) === 60, "mapa: 10 mundos e 60 unidades");
  const md = X.medalhas(P); tv(md.length >= 12 && md.every(m => m.v <= m.n && m.ic && m.t && m.d) && md.find(m => m.id === "series").v === 1, "medalhas com quanto falta");
  const ps = X.passaporte(P); tv(ps.length === 16 && ps.find(c => c.id === "lab").ok && !ps.find(c => c.id === "m1").ok, "passaporte: 10 mundos e 6 áreas");
  tv(X.atividades(P).length === 10 && X.atividades(P).find(a => a[0].startsWith("Séries"))[1] === 1, "o resumo de atividades do certificado");
  /* os ganchos nas telas */
  const app = ler("js/app.js"), con = ler("js/construtor.js"), lab = ler("js/laboratorio.js"), inv = ler("js/investigar.js"), mr = ler("js/mundoreal.js"), ci = ler("js/cientistas.js");
  tv(app.includes("conquistar(tipo, id)") && app.includes("l.includes(id)") && app.includes('this.conquistar("des"'), "o progresso guarda cada conquista uma vez e conta o desafio no fim da partida");
  tv(con.includes('conquistar("eq"') && con.includes('conquistar("ser"') && con.includes("auto: true") && con.includes("!cam().passos.some(p => p.auto)"), "Construtor: equação certa e série completa sem o completar pela base");
  tv(lab.includes('conquistar("hip", "exp:"') && lab.includes('conquistar("exp"') && lab.includes('conquistar("bq", `exp-'), "Laboratório: hipótese, experimento concluído e questões");
  tv(inv.includes('conquistar("inv"') && inv.includes('conquistar("refl"') && mr.includes('conquistar("tema"') && ci.includes('conquistar("cie"'), "investigações, Mundo Real e cientistas");
  tv(!/GEPTEC_AUTH\.(ranking|lista)|posição no ranking|vidas restantes|−\s*\d+ XP|-\d+ XP/i.test(ler("js/progresso.js") + ler("js/xp.js")) && !/Math\.max\(0,/.test(ler("js/xp.js")), "sem ranking público, vidas ou desconto de XP");
  const rotasApp = [...app.match(/const ROTAS = \{([^}]*)\}/)[1].matchAll(/(\w+):/g)].map(m => m[1]);
  tv(["progresso", "certificado"].every(r => rotasApp.includes(r)) && app.includes('r: "progresso"'), "rotas Meu progresso e Certificado, com item no menu");
  tv(["xp", "progresso", "certificado"].every(m => ler("sw.js").includes(`"${m}"`)), "XP, progresso e certificado funcionam sem internet");
  tv(ler("js/certificado.js").includes("não vale carga horária") && ler("js/certificado.js").includes("não é guardado nem enviado"), "o certificado é de participação e não guarda o nome");
}

/* 11. V8.0 (parte B): banco de questões, correção, diagnóstico do erro, simulado e diagnóstica */
{
  const tv = (c, n, x = "") => t(`V8.0 B · ${n}`, c, x), ler = f => fs.readFileSync(path.join(RAIZ, f), "utf8");
  const Bq = await import("../js/banco/indice.js"), Tm = await import("../js/banco/temas.js"), Au = await import("../js/banco/autorais.js");
  const Ji = await import("../js/jornada/indice.js"), Ex = await import("../js/lab/experimentos.js"), Mr = await import("../js/lab/mundoreal.js");
  const DD = { ...D, porId: por }, Q = Bq.banco(DD), REF = { ...Ji.REFS, ...Ex.REFS_LAB };
  tv(Q.length >= 500, `pelo menos 500 questões (${Q.length})`);
  tv(new Set(Q.map(q => q.id)).size === Q.length, "identificadores únicos");
  const ruins = Q.map(q => [q.id, Bq.validar(q)]).filter(([, e]) => e.length);
  tv(!ruins.length, "todas as questões têm os campos da seção 30 e são coerentes", JSON.stringify(ruins.slice(0, 3)));
  tv(Object.keys(Tm.FORMATOS).every(f => Q.some(q => q.formato === f)) && Q.every(q => Tm.FORMATOS[q.formato]), "os 12 formatos estão no banco");
  tv(Tm.TEMAS.every(tm => Q.filter(q => q.tema === tm.id).length >= 3), "os 10 temas com pelo menos 3 questões cada");
  tv([1, 2, 3, 4, 5].every(n => Q.some(q => q.nivel === n)), "os 5 níveis de dificuldade");
  tv(Object.keys(Tm.ERROS).length === 10 && Tm.ERROS.meiavida, "10 categorias de erro (as 9 do jogo e a meia-vida)");
  tv(Q.every(q => q.ref.every(r => REF[r])), "toda referência citada existe na bibliografia");
  tv(Q.every(q => q.rev === Tm.REVISAO.aguardando || q.rev === Tm.REVISAO.automatica), "toda questão mostra a situação de revisão");
  /* nenhuma atribuição a prova oficial nas questões do RadioLab */
  tv(!Q.some(q => /\b(enem|fuvest|unicamp|vestibular|inep)\b/i.test([q.enun, q.res, ...(q.op || [])].join(" "))), "nenhuma questão é atribuída ao ENEM ou a vestibular");
  /* os exercícios do Laboratório e do Mundo Real entram com os mesmos códigos do XP */
  const nExp = Ex.EXPERIMENTOS.reduce((s, e) => s + e.q.length, 0), nMr = Mr.MUNDO.reduce((s, m) => s + m.ex.length, 0);
  tv(Q.filter(q => q.origem === "experimento").length === nExp && Ex.EXPERIMENTOS.every(e => e.q.every((_, k) => Bq.porId(DD, `exp-${e.id}-${k + 1}`))), "exercícios do Laboratório com os códigos exp-<id>-<n>");
  tv(Q.filter(q => q.origem === "mundo").length === nMr && Mr.MUNDO.every(m => m.ex.every((_, i) => Bq.porId(DD, `mr-${m.id}-${i + 1}`))), "exercícios do Mundo Real com os códigos mr-<id>-<n>");
  tv(!Q.some(q => /^(u|un)-/.test(q.id)), "as questões da Jornada ficam fora (já valem XP lá)");
  /* meias-vidas citadas nas autorais batem com a base */
  const citadas = [["carbono-14", "c-14", "5 700 anos"], ["radônio-222", "rn-222", "3,8222 dias"], ["flúor-18", "f-18", "109,77 minutos"], ["trítio", "h-3", "12,32 anos"], ["césio-137", "cs-137", "30,08 anos"], ["cobalto-60", "co-60", "1 925,28 dias"], ["iodo-131", "i-131", "8,0252 dias"], ["urânio-238", "u-238", "4,468 bilhões"], ["neptúnio-237", "np-237", "2,144 milhões"], ["rádio-226", "ra-226", "1 600 anos"]];
  const val = id => { const n = por.get(id).meiaVida; return String(n.valor); };
  tv(citadas.every(([, id, txt]) => { const v = parseFloat(txt.replace(/\s/g, "").replace(",", ".")), b = parseFloat(val(id)); return Math.abs(v - (txt.includes("bilh") ? b / 1e9 : txt.includes("milh") ? b / 1e6 : b)) < 1e-6 * Math.max(1, v); }), "as meias-vidas citadas nas questões autorais são as da base");
  const txtAu = Au.AUTORAIS.map(q => JSON.stringify(q)).join(" ");
  tv(citadas.every(([, , txt]) => txtAu.includes(txt)), "cada meia-vida conferida aparece mesmo nas autorais");
  /* correção: cada formato */
  const pega = f => Q.find(q => q.formato === f);
  tv(Q.filter(q => Array.isArray(q.op)).every(q => Bq.corrigir(q, q.c).certo && q.op.every((_, i) => i === q.c || (Bq.corrigir(q, i).certo === false && Tm.ERROS[Bq.corrigir(q, i).cat] && Bq.corrigir(q, i).texto))), "escolha: a certa vale e cada distrator devolve a categoria e a justificativa");
  tv(Q.filter(q => q.formato === "calculo").every(q => Bq.corrigir(q, String(q.resp.v).replace(".", ",")).certo && q.erros.every(e => { const r = Bq.corrigir(q, e.v); return !r.certo && r.cat === e.cat; })), "cálculo: aceita vírgula e reconhece cada erro previsto com a sua categoria");
  const ce = pega("calculo"); tv(Bq.corrigir(ce, "abc").cat === null && Bq.corrigir(ce, "999999").cat === "calculo", "cálculo: texto pede número; valor desconhecido cai em erro de cálculo");
  const eq = pega("equacao"), E = eq.eq;
  tv(Bq.corrigir(eq, { ...E, simbolo: E.simbolo.toLowerCase() }).certo && Bq.corrigir(eq, { ...E, A: E.A + 4 }).cat === "massa" && Bq.corrigir(eq, { ...E, Z: E.Z + 2 }).cat === "carga" && Bq.corrigir(eq, { ...E, simbolo: "Xx" }).cat === "identificacao" && Bq.corrigir(eq, { A: 1, Z: 1, simbolo: "H" }).cat === "emissao", "equação: diagnostica massa, carga, símbolo e emissão");
  const se = pega("serie"); tv(Bq.corrigir(se, se.ordem).certo && Bq.corrigir(se, se.ordem.slice().reverse()).cat === "ordem", "série: ordem certa e ordem trocada");
  const od = pega("ordenacao"); tv(Bq.corrigir(od, od.ordem).certo && !Bq.corrigir(od, od.ordem.slice().reverse()).certo, "ordenação");
  const as = pega("associacao"); tv(Bq.corrigir(as, as.pares.map(p => p[1])).certo && !Bq.corrigir(as, as.pares.map(p => p[1]).reverse()).certo, "associação");
  tv(Q.filter(q => q.formato === "preenchimento").every(q => Bq.corrigir(q, "  " + q.aceitas[0].toUpperCase() + " ").certo && !Bq.corrigir(q, "xyz").certo), "preenchimento: ignora maiúsculas, acentos e espaços");
  const di = pega("discursiva"); tv(Bq.corrigir(di, "texto").autoavaliacao && Bq.autoavaliar(di, di.criterios.length).certo && !Bq.autoavaliar(di, 0).certo, "discursiva: autoavaliação pelos critérios, sem nota automática");
  /* simulado e diagnóstica */
  const s1 = Bq.simulado(Q, { n: 10, seed: 5 }), s2 = Bq.simulado(Q, { n: 10, seed: 5 });
  tv(s1.length === 10 && s1.map(q => q.id).join() === s2.map(q => q.id).join() && new Set(s1.map(q => q.tema)).size >= 8 && !s1.some(q => q.formato === "discursiva"), "simulado: 10 questões de temas variados, repetível pela semente, sem discursiva");
  const dg = Bq.diagnostica(Q, 3); tv(dg.length === 20 && Tm.TEMAS.every(tm => dg.filter(q => q.tema === tm.id).length === 2) && dg.every(q => q.nivel <= 3), "diagnóstica: duas questões de cada tema, níveis 1 a 3");
  const rel = Bq.relatorio(s1.map((q, k) => ({ q, r: k < 4 ? { certo: true } : { certo: false, cat: "massa" } })));
  tv(rel.certas === 4 && rel.total === 10 && rel.porCat.massa === 6 && Object.values(rel.porTema).reduce((s, v) => s + v.total, 0) === 10, "relatório: acertos por tema e erros por categoria");
  tv(Bq.ordemOpcoes(pega("vf"), 9).join() === "0,1" && Bq.ordemOpcoes(pega("multipla"), 9).length === pega("multipla").op.length, "verdadeiro ou falso não embaralha; múltipla escolha embaralha");
  /* telas, rotas e sem internet */
  const app = ler("js/app.js"), qs = ler("js/questoes.js");
  tv(app.includes('questoes: "questoes"') && app.includes('r: "questoes/praticar"') && app.includes('r: "questoes/enem"') && !app.includes('v: "V8.0"'), "rota #/questoes e os dois itens do menu (sem ‘em desenvolvimento’)");
  tv(["questoes", "banco/temas", "banco/gerar", "banco/autorais", "banco/indice", "banco/render"].every(m => ler("sw.js").includes(`"${m}"`)), "o banco funciona sem internet");
  tv(qs.includes('conquistar("bq", q.id)') && !/-\s*\d+\s*XP|perde(r)? XP/i.test(qs), "acerto vale XP uma vez; errar não tira XP");
  tv(qs.includes("gov.br/inep") && qs.includes("não reproduz questões de provas oficiais") && !/cronômetro obrigatório|tempo esgotado|tempo acabou/i.test(qs), "ENEM só com fontes oficiais; cronômetro só opcional");
  tv(qs.includes("pvSair") && qs.includes("Sair sem terminar"), "o simulado tem botão de sair");
}

/* ---------- V9.0: turmas, aula ao vivo e painel pedagógico ---------- */
{
  const tv = (c, n, x = "") => t(`V9.0 · ${n}`, c, x), ler = f => fs.readFileSync(path.join(RAIZ, f), "utf8");
  globalThis.location ??= { href: "http://localhost/particulasradioativas/" }; globalThis.window ??= globalThis; globalThis.document ??= {};
  const S = await import("../js/sala-pecas.js"), Pn = await import("../js/painel.js");
  const php = fs.readFileSync(path.join(RAIZ, "../api/radiolab-sala.php"), "utf8");
  const od = {}; for (const m of php.matchAll(/'([a-z0-9-]+)' => \['([a-z0-9-]+)', (\d+), (\d+), '([a-z0-9-]+)', (\d+), (\d+)\]/g)) od[m[1]] = [m[2], +m[3], +m[4], m[5], +m[6], +m[7]];
  tv(S.DESAFIOS.length === Object.keys(od).length && S.DESAFIOS.every(d => JSON.stringify(od[d.id]) === JSON.stringify([...d.pai, ...d.fim])), "os desafios de série da sala são os mesmos no navegador e no servidor");
  const oe = {}; for (const m of php.matchAll(/'(alfa|betaMenos|betaMais|captura|gama)' => \[(-?\d+), (-?\d+)\]/g)) oe[m[1]] = [+m[2], +m[3]];
  tv(Object.keys(S.EMISSAO).every(k => oe[k] && oe[k][0] === S.EMISSAO[k][0] && oe[k][1] === S.EMISSAO[k][1]) && Object.keys(oe).length === 5, "as emissões mudam Z e A do mesmo jeito no navegador e no servidor");
  tv(S.DESAFIOS.every(d => por.has(d.pai[0]) && por.has(d.fim[0]) && N(d.pai[0]).Z === d.pai[1] && N(d.pai[0]).A === d.pai[2] && N(d.fim[0]).Z === d.fim[1] && N(d.fim[0]).A === d.fim[2]), "cada desafio usa nuclídeos da base, com Z e A certos");
  /* cada desafio tem solução: nα e nβ⁻ pelo balanço */
  tv(S.DESAFIOS.every(d => { const dA = d.pai[2] - d.fim[2]; if (dA % 4) return false; const na = dA / 4, nb = d.fim[1] - (d.pai[1] - 2 * na); if (nb < 0) return false; return S.chegou(d, [...Array(na).fill("alfa"), ...Array(nb).fill("betaMenos")]); }), "todo desafio da sala tem solução com α e β⁻");
  const u = S.DESAFIOS[0]; tv(S.chegou(u, [...Array(8).fill("alfa"), ...Array(6).fill("betaMenos")]) && !S.chegou(u, Array(8).fill("alfa")) && !S.chegou(u, []), "a série do U-238 fecha com 8α e 6β⁻; incompleta ou vazia não fecha");
  tv(Object.keys(S.TIPOS).join() === "modelo,conteudo,perg,enq,serie,cartas,quadro", "a aula ao vivo tem os sete tipos de atividade");
  const dm = Pn.demo(); const ind = dm.alunos.map(a => Pn.indicadores(Pn.deResumo(a.prog)));
  tv(Pn.DEF.length === 12 && ind.every(i => i.unidades >= 0 && i.porMundo.length === 10 && i.acertos >= 0 && i.acertos <= 100 && Number.isFinite(i.xp)), "painel: 12 indicadores, com números válidos para cada estudante");
  tv(Pn.indicadores(Pn.deResumo({})).unidades === 0 && Pn.indicadores(Pn.deResumo({})).xp === 0, "painel: estudante sem progresso não quebra os indicadores");
  const app = ler("js/app.js"), pn = ler("js/painel.js");
  tv(["turmas: \"turmas\"", "aovivo: \"aovivo\"", "painel: \"painel\""].every(s => app.includes(s)) && !app.includes('v: "V9.0"'), "rotas de Turmas, Aula ao Vivo e Painel");
  tv(pn.includes("DEMONSTRAÇÃO") && pn.includes("DADOS REAIS") && pn.includes("Ver em tabela"), "o painel separa dados reais da demonstração e tem a tabela de cada gráfico");
  tv(["turmas", "aovivo", "sala-host", "sala-pecas", "painel"].every(m => ler("sw.js").includes(`"${m}"`)), "turmas, aula e painel abrem sem internet (o que não depende do servidor)");
  const av = ler("js/aovivo.js"); tv(av.includes("Sair") && !/acertos\s*:/.test(av.match(/revelar[\s\S]{0,200}/)?.[0] || ""), "a aula tem botão de sair; a correção dos grupos fica no servidor");
  tv(!/ranking público|vidas|perde(r)? XP/i.test(ler("js/turmas.js") + pn), "sem ranking público, sem vidas e sem perder XP");
}

/* ---------- V10.0 A: caderno do professor e BNCC ---------- */
{
  const tv = (c, n, x = "") => t(`V10.0 · ${n}`, c, x), ler = f => fs.readFileSync(path.join(RAIZ, f), "utf8");
  globalThis.location ??= { href: "http://localhost/particulasradioativas/" };
  const Pf = await import("../js/professor-dados.js"), J = await import("../js/jornada/indice.js");
  const E = (await import("../js/lab/experimentos.js")).EXPERIMENTOS, I = (await import("../js/lab/investigacoes.js")).INVESTIGACOES, Mr = (await import("../js/lab/mundoreal.js")).MUNDO, Mo = Pm.MODOS;
  const app = ler("js/app.js"), rotas = Object.keys(eval("({" + app.match(/const ROTAS = \{([^}]*)\}/)[1] + "})"));
  const ids = { unidade: J.UNIDADES.map(u => u.id), laboratorio: E.map(e => e.id), investigar: I.map(e => e.id), mundoreal: Mr.map(e => e.id), jogar: Mo.map(m => m.id), questoes: ["praticar", "lista", "simulado", "diagnostica", "enem"], modelos: ["comparar"], painel: ["demo"] };
  const ruins = Object.entries(Pf.RECURSOS).filter(([, [r]]) => { const [b, s] = r.split("/"); return !rotas.includes(b) || (s && !(ids[b] || []).includes(s)); });
  tv(ruins.length === 0, "todo recurso citado no caderno abre uma página que existe", ruins.map(r => r[0]).join());
  const usados = [...Pf.FUNDAMENTOS.flatMap(f => f.r), ...Pf.MOMENTOS.flatMap(m => m.r), ...Pf.AULAS.flatMap(a => a.passos.flatMap(p => p[2])), ...Pf.SEQUENCIA.flatMap(s => s[4]), ...Pf.PROJETOS.flatMap(p => p.r), ...Pf.BNCC.flatMap(h => h.r), ...Pf.MATRIZ.map(m => m[1])];
  tv(usados.every(k => Pf.RECURSOS[k]), "o caderno só cita recursos cadastrados", usados.filter(k => !Pf.RECURSOS[k]).join());
  const REF = ["Aprendizagem significativa", "Construtivismo", "Ensino por investigação", "Aprendizagem baseada em jogos", "Aprendizagem baseada em problemas", "Metodologias ativas", "Alfabetização científica", "Gamificação educacional", "Desenho Universal para a Aprendizagem (DUA)", "Ensino de Ciências na perspectiva CTSA", "Representações macroscópicas, submicroscópicas e simbólicas"];
  tv(Pf.FUNDAMENTOS.length === 11 && REF.every((r, i) => Pf.FUNDAMENTOS[i].t === r) && Pf.FUNDAMENTOS.every(f => f.ref && f.no && f.r.length), "os 11 referenciais da seção 35, cada um com o uso no RadioLab e a referência");
  tv(Pf.MOMENTOS.map(m => m.t).join("|") === "Diagnóstico inicial|Contextualização|Levantamento de hipóteses|Exploração conceitual|Aplicação do jogo|Investigação|Avaliação|Reflexão", "os 8 momentos do caderno, na ordem do prompt");
  tv(Pf.MOMENTOS.every(m => m.obj && m.prof && m.est && m.ev && m.dua && m.r.length), "cada momento tem objetivo, papel do professor e do estudante, evidência e cuidado de inclusão");
  tv(Pf.AULAS.length >= 3 && Pf.AULAS.every(a => a.passos.reduce((s, p) => s + p[0], 0) === 50), "as aulas somam 50 minutos cada");
  tv(Pf.SEQUENCIA.length === 6 && [1, 2, 3, 4, 5, 6, 7, 8].every(n => Pf.SEQUENCIA.some(s => s[2].includes(n))), "a sequência de 6 aulas passa pelos 8 momentos");
  const COMP = ["Química", "Física", "Matemática", "Biologia", "História", "Geografia", "Educação ambiental", "Tecnologia", "Saúde", "Ética e sociedade"];
  tv(COMP.every(c => Pf.COMPONENTES.some(x => x[0] === c)) && Pf.PROJETOS.every(p => p.areas.every(a => COMP.includes(a)) && p.areas.length >= 3), "componentes da seção 36 e projetos com pelo menos três áreas");
  const OBR = ["EM13CNT103", "EM13CNT104", "EM13CNT205", "EM13CNT301", "EM13CNT302", "EM13CNT303"];
  tv(OBR.every(c => Pf.BNCC.some(h => h.cod === c && !h.extra)), "as seis habilidades pedidas estão mapeadas");
  tv(Pf.BNCC.every(h => /^EM13CNT\d{3}$/.test(h.cod) && h.texto.length > 150 && h.pag >= 550 && h.pag <= 565 && h.r.length >= 3), "cada habilidade tem o texto oficial, a página do PDF e as atividades");
  tv(Pf.BNCC[0].texto.startsWith("Utilizar o conhecimento sobre as radiações e suas origens") && Pf.BNCC.find(h => h.cod === "EM13CNT205").texto.endsWith("reconhecendo os limites explicativos das ciências."), "texto de habilidades conferido com o PDF do MEC");
  const todas = Pf.BNCC.map(h => h.cod), cont = c => Pf.MATRIZ.filter(m => m[2].includes(c)).length;
  tv(Pf.MATRIZ.every(m => ids.unidade.includes(m[0]) && m[2].every(c => todas.includes(c)) && m[3]) && todas.every(c => cont(c) < Pf.MATRIZ.length) && Pf.MATRIZ.every(m => m[2].length <= 2), "matriz: unidades reais, no máximo duas habilidades por linha e nenhuma habilidade em todas");
  tv(OBR.every(c => cont(c) > 0), "toda habilidade pedida aparece na matriz");
  tv(app.includes('professor: "professor"') && app.includes('r: "professor"') && !app.includes('v: "V10.0"') && ["professor", "professor-dados"].every(m => ler("sw.js").includes(`"${m}"`)), "rota #/professor no menu e sem internet");
}

/* ---------- V10.0 B: os três modos que faltavam ---------- */
{
  const tv = (c, n, x = "") => t(`V10.0 · ${n}`, c, x), ler = f => fs.readFileSync(path.join(RAIZ, f), "utf8");
  globalThis.location ??= { href: "http://localhost/particulasradioativas/" };
  const Me = await import("../js/memoria.js"), Dp = { ...D, porId: por };
  tv(Pm.MODOS.length === 12 && Pm.MODOS.every(m => !m.v && m.icone) && Pm.JOGAVEIS.length === 12, "os 12 modos da seção 16 estão jogáveis, nenhum 'em desenvolvimento'");
  let uni = true, tam = true;
  for (const nv of Object.keys(Me.NIVEL_MEM)) for (let s = 1; s <= 40; s++) { const g = Me.gerarMemoria(Dp, nv, s), f = g.cartas.map(c => c.t); if (new Set(f).size !== f.length) uni = false; if (g.pares.length !== Me.NIVEL_MEM[nv].pares || g.cartas.length !== 2 * g.pares.length) tam = false; }
  tv(uni, "memória: nenhuma face se repete no tabuleiro (40 sorteios por nível)"); tv(tam, "memória: cada nível tem o número certo de pares");
  const pr = Me.candidatos(Dp, "produto");
  tv(pr.length > 20 && pr.every(p => Dp.nuclideos.some(n => (p.a.startsWith(n.nome + " ")) && (n.modos || []).some(m => m.produto && por.get(m.produto).nome === p.b))), "memória: todo decaimento → produto vem de um modo documentado na base");
  const g = Me.gerarMemoria(Dp, "intermediario", 3), c0 = g.cartas[0], par = g.cartas.find(c => c.p === c0.p && c !== c0), outra = g.cartas.find(c => c.p !== c0.p);
  tv(Me.formaPar(c0, par) && !Me.formaPar(c0, outra) && !Me.formaPar(c0, c0), "memória: par certo, par errado e a mesma carta duas vezes");
  tv(Me.pontosMemoria(8, 0) === 80 && Me.pontosMemoria(8, 100) === 0, "memória: pontos nunca ficam negativos");
  const X = await import("../js/modos-extra.js"), d = { modo: "cadeia", nivel: "avancado", sid: "u238", rodadas: 10, tempo: 120, dicas: false, gabarito: true, titulo: "Série do urânio. 2º B" };
  const cod = X.codificar(d), vo = X.decodificar(cod);
  tv(JSON.stringify(vo) === JSON.stringify(d), "desafio do professor: o link leva exatamente as regras escolhidas", cod);
  tv(X.decodificar(cod.replace("avancado", "deus")) === null && X.decodificar(cod.replace(".10.", ".999.")) === null && X.decodificar("coop.basico.-.5.0.1.1.x") === null && X.decodificar(X.codificar({ ...d, titulo: "<script>" })) === null && X.decodificar("a.b") === null, "desafio do professor: link alterado ou com modo, nível ou rodadas fora da lista é recusado");
  tv(X.BASES.every(b => Pm.JOGAVEIS.includes(b)) && !X.BASES.includes("professor") && !X.BASES.includes("coop"), "o desafio só usa modos que existem e não chama a si mesmo");
  const mx = ler("js/modos-extra.js"); tv(mx.includes("#/aovivo") && mx.includes("Construir a série") && mx.includes('tipo: "link"'), "missão cooperativa pela aula ao vivo; desafio vai para a turma como tarefa");
  tv(["memoria", "modos-extra"].every(m => ler("sw.js").includes(`"${m}"`)), "os modos novos funcionam sem internet");
  tv(!/\(V3\.0\)\.<\/p>/.test(ler("js/nuclideo.js")), "a ficha não promete mais a espectroscopia para uma versão passada");
}

console.log(`${ok} testes passaram, ${falhas} falharam.`);
process.exit(falhas ? 1 : 0);
