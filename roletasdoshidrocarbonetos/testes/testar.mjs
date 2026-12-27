/* Roletas dos Hidrocarbonetos · testes sem navegador
   Rodar na pasta do projeto:  node testes/testar.mjs
   Confere a química (nomes e fórmulas de todas as cadeias da 1ª etapa e de amostras da 2ª), as roletas dos
   apêndices, o sorteio justo, a correção da rodada e se os arquivos do modo sem internet estão completos. */
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import * as Q from "../js/quimica.js?v=20261227j";
import { ROLETAS, sortear } from "../js/roleta.js?v=20261227j";
import * as R from "../js/rodada.js?v=20261227j";
import { UNIDADES, EXEMPLO_CAP, QUESTOES_CAP, REVISAO } from "../js/conteudo.js?v=20261227j";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
let ok = 0, falhas = 0;
import { nomear } from "../../organica/js/nomenclatura.js";
const t = (nome, cond, extra = "") => { if (cond) ok++; else { falhas++; console.log("❌", nome, extra); } };
const ler = f => readFileSync(join(RAIZ, f), "utf8");

/* 1. nomes que o capítulo e os livros trazem */
const nome = cad => Q.nomeCerto(cad);
t("metano", nome({ n: 1, lig: "an", ramos: [] }).nome === "metano");
t("etino", nome({ n: 2, lig: "in", pos: 1, ramos: [] }).nome === "etino");
t("propeno (o capítulo escreve prop-2-eno)", /^prop(-1-)?eno$/.test(nome({ n: 3, lig: "en", pos: 2, ramos: [] }).nome), nome({ n: 3, lig: "en", pos: 2, ramos: [] }).nome);
t("but-2-eno", nome({ n: 4, lig: "en", pos: 2, ramos: [] }).nome === "but-2-eno");
const ex = nome(EXEMPLO_CAP);
t("exemplo do capítulo → 4-etil-2-metil-heptano", ex.ok && ex.nome.replace(/-/g, "") === "4etil2metilheptano", ex.nome);
t("2,2-dimetilpropano", nome({ n: 3, lig: "an", ramos: [{ pos: 2, tam: 1 }, { pos: 2, tam: 1 }] }).nome.replace(/-/g, "") === "2,2dimetilpropano");
t("2-metilpent-2-eno", nome({ n: 5, lig: "en", pos: 2, ramos: [{ pos: 2, tam: 1 }] }).nome === "2-metilpent-2-eno", nome({ n: 5, lig: "en", pos: 2, ramos: [{ pos: 2, tam: 1 }] }).nome);
const q3 = Q.formulaDe(nome({ n: 5, lig: "en", pos: 2, ramos: [{ pos: 2, tam: 1 }] }).m);
t("Questão 3: C6H12", q3.c === 6 && q3.h === 12);

/* 2. todas as cadeias da 1ª etapa: o nome existe, a fórmula segue a fórmula geral, a resposta certa vale 100 */
let combos1 = 0;
for (let n = 1; n <= 8; n++) for (const lig of ["an", "en", "in"]) {
  if (lig !== "an" && n < 2) continue;
  for (const pos of lig === "an" ? [0] : Q.posicoesLigacao(n, lig)) {
    const cad = { n, lig, pos, ramos: [] }, c = nome(cad);
    if (!c.ok) { t(`nome de ${n}${lig}${pos}`, false, c.motivo); continue; }
    combos1++;
    const f = Q.formulaDe(c.m), hEsp = lig === "an" ? 2 * n + 2 : lig === "en" ? 2 * n : 2 * n - 2;
    t(`fórmula geral ${c.nome}`, f.c === n && f.h === hEsp, `${f.c} ${f.h}`);
    t(`prefixo no nome ${c.nome}`, c.nome.includes(Q.PREFIXOS[n]));
    const comb = { n, lig, tams: [], acertos: { prefixo: true, infixo: true, ramos: [] } };
    const resp = { ...R.novaResp(comb), pos, h: Q.hidrogenios(c.m).slice(0, n).map(String), c: String(f.c), hh: String(f.h), nome: c.nome, just: "Escolhi pela menor numeração da ligação." };
    const av = R.avaliar(comb, resp, 1);
    t(`100 pontos para ${c.nome}`, av.pronta && av.pontos === 100 && av.correta, JSON.stringify(av.crit?.filter(k => !k.ok)));
    const av0 = R.avaliar(comb, { ...resp, nome: "xyz", c: "0" }, 1);
    t(`resposta errada não é correta (${c.nome})`, !av0.correta && av0.pontos < 100);
  }
}
t("há cadeias de 1ª etapa suficientes", combos1 >= 30, combos1);
t("1C com dupla é impossível", !!Q.impossivel({ n: 1, lig: "en", ramos: [] }));

/* 3. 2ª etapa: montagens válidas existem e a resposta certa vale 100 */
let combos2 = 0, comMont = 0;
for (let n = 1; n <= 8; n++) for (const lig of ["an", "en", "in"]) for (const tams of [[1], [2], [1, 1], [1, 2], [3, 1]]) {
  const comb = { n, lig, tams, acertos: { prefixo: true, infixo: true, ramos: tams.map(() => true) } };
  combos2++;
  const ms = Q.montagens(comb, 3);
  if (!ms.length) { t(`sem montagem explicada (${n}${lig}${tams})`, typeof Q.semMontagem(comb) === "string" || !!Q.semMontagem(comb)); continue; }
  comMont++;
  for (const m of ms) {
    const resp = { ...R.novaResp(comb), pos: m.pos, ramos: m.ramos.map(r => r.pos ?? r) };
    const cad = R.cadDe(comb, resp), c = nome(cad);
    if (!c.ok) { t(`montagem nomeável ${n}${lig}${tams}`, false, c.motivo); continue; }
    const f = Q.formulaDe(c.m);
    Object.assign(resp, { nPrincipal: String(c.nPrincipal), c: String(f.c), hh: String(f.h), nome: c.nome, just: "A cadeia principal é a mais longa." });
    const av = R.avaliar(comb, resp, 2);
    t(`100 pontos 2ª etapa ${c.nome}`, av.pronta && av.pontos === 100 && av.correta, JSON.stringify(av.crit?.filter(k => !k.ok)));
  }
}
t("a maioria dos sorteios da 2ª etapa tem montagem", comMont / combos2 > .5, `${comMont}/${combos2}`);

/* 4. conferência do nome: variantes aceitas, numeração errada reconhecida */
const p1 = nome({ n: 3, lig: "en", pos: 1, ramos: [] });
t("aceita propeno", Q.conferirNome("propeno", p1).certo);
t("aceita 1-propeno (forma antiga)", Q.conferirNome("1-propeno", p1).certo);
const b2 = nome({ n: 4, lig: "en", pos: 2, ramos: [] });
t("but-1-eno não serve para but-2-eno", !Q.conferirNome("but-1-eno", b2).certo);
t("dica de numeração", !Q.conferirNome("but-1-eno", b2).numeracao && /numera/.test(Q.conferirNome("but-1-eno", b2).dica));
t("maiúsculas e espaços", Q.conferirNome(" But-2-Eno ", b2).certo);

/* 5. as roletas são as dos apêndices */
t("Roleta 01 tem 1C a 8C", JSON.stringify(ROLETAS.prefixos.setores.map(s => s.v).sort()) === JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8]));
const conta = v => ROLETAS.infixos.setores.filter(s => s.v === v).length;
t("Roleta 02: 2 de cada (an, en, in, gire)", ["an", "en", "in", "gire"].every(v => conta(v) === 2));
t("Roleta 03: 4 de 1 ramo e 4 de 2", ROLETAS.ramos.setores.filter(s => s.v === 1).length === 4 && ROLETAS.ramos.setores.length === 8);
t("toda fatia tem texto falado", Object.values(ROLETAS).every(r => r.setores.every(s => s.fala)));

/* 6. sorteio justo: 80 000 sorteios em 8 fatias ficam perto de 10 000 cada */
const cont = Array(8).fill(0);
for (let i = 0; i < 80000; i++) cont[sortear(8)]++;
t("sorteio uniforme", cont.every(c => Math.abs(c - 10000) < 450), cont.join(" "));
t("sorteio dentro do intervalo", Array.from({ length: 2000 }, () => sortear(3)).every(k => k >= 0 && k < 3));

/* 7. conteúdo */
t("5 unidades", UNIDADES.length === 5);
t("cada unidade tem 3 questões com resposta válida", UNIDADES.every(u => u.quiz?.length === 3 && u.quiz.every(q => q.op[q.c] !== undefined)), "");
t("5 questões do capítulo", QUESTOES_CAP.length === 5);
t("revisão científica listada", REVISAO.length >= 4);

/* 8. arquivos e carimbos */
const sw = ler("sw.js"), js = readdirSync(join(RAIZ, "js")).filter(f => f.endsWith(".js")).map(f => f.replace(".js", ""));
const mods = (sw.match(/MODULOS\s*=\s*\[([^\]]+)\]/) || [, ""])[1];
t("sw.js guarda todos os módulos", js.every(m => mods.includes(`"${m}"`)), js.filter(m => !mods.includes(`"${m}"`)).join(","));
const html = ler("index.html");
for (const f of ["css/roletas.css", "js/app.js", "geptec-kit.js", "manifest.webmanifest", "geptec-circulo.png", "icone-192.png", "icone-512.png", "validacao.html", "contato.html", "acessos.html", "editar.html"])
  t(`existe ${f}`, existsSync(join(RAIZ, f)));
const carimbos = new Set();
for (const f of ["index.html", ...js.map(m => `js/${m}.js`)]) for (const m of ler(f).matchAll(/\.(?:js|css)\?v=(\d{8}[a-z])/g)) carimbos.add(m[1]);
t("um carimbo só nos módulos", carimbos.size === 1, [...carimbos].join(","));
t("sw registrado com o mesmo carimbo", [...carimbos].every(c => ler("js/offline.js").includes(`sw.js?v=${c}`)));
t("página carrega a acessibilidade", html.includes("../acessibilidade.js"));
t("Linhas 1 e 4 na página", /\[1,\s*"Tecnologias Educacionais e Jogos"\]/.test(html) && /\[4,\s*"Recursos Didáticos/.test(html));
t("motor do OrganiLab existe", existsSync(join(RAIZ, "../organica/js/nomenclatura.js")) && existsSync(join(RAIZ, "../organica/js/estrutura.js")));

/* 9. moléculas em 3D: geometria real, botões do conteúdo e galeria */
const G = await import("../js/geom3d.js?v=20261227j"), M3 = await import("../js/mol3d.js?v=20261227j");
const D = (g, i, j) => Math.hypot(...g.atomos[i].p.map((v, k) => v - g.atomos[j].p[k]));
const COMP = { "CC1": 1.54, "CC2": 1.34, "CC3": 1.2, "CH1": 1.09 };
function geomOk(cad, rot) {
  const c = Q.nomeCerto(cad); if (!c.ok) return t(`3D ${rot}: tem nome`, false);
  const g = G.geometria(c.m), f = Q.formulaDe(c.m);
  let erroL = 0, erroA = 0;
  g.ligacoes.forEach(l => { const k = (g.atomos[l.a].el + g.atomos[l.b].el).replace("HC", "CH") + l.ordem; erroL = Math.max(erroL, Math.abs(D(g, l.a, l.b) - COMP[k])); });
  g.atomos.forEach((a, i) => { if (a.el !== "C") return; const v = g.ligacoes.filter(l => l.a === i || l.b === i).map(l => l.a === i ? l.b : l.a);
    for (let x = 0; x < v.length; x++) for (let y = x + 1; y < v.length; y++) erroA = Math.max(erroA, Math.abs(G.anguloEm(g, v[x], i, v[y]) - G.ANGULO[a.hib])); });
  t(`3D ${rot}: ${f.c} C e ${f.h} H`, g.atomos.filter(a => a.el === "C").length === f.c && g.atomos.filter(a => a.el === "H").length === f.h);
  t(`3D ${rot}: comprimentos`, erroL < 1e-6, erroL);
  t(`3D ${rot}: ângulos`, erroA < 0.05, erroA);
  t(`3D ${rot}: átomos sem se encostar`, G.menorContato(g) > 1.7, G.menorContato(g));
}
M3.COTIDIANO.forEach(x => geomOk(x.cad, x.titulo));
const amostra = []; for (let n = 1; n <= 10; n++) for (const lig of ["an", "en", "in"]) for (const p of lig === "an" ? [0] : Q.posicoesLigacao(n, lig)) amostra.push({ n, lig, pos: p });
amostra.forEach(c => geomOk(c, `${c.n}${c.lig}${c.pos || ""}`));
geomOk(EXEMPLO_CAP, "exemplo do capítulo");
const N = await import("../../organica/js/nomenclatura.js");
const sem = s => s.replace(/ciclo-he/g, "cicloe").replace(/-/g, "");   // o motor usa a grafia antiga (cicloexano); o jogo, a atual (ciclo-hexano)
for (const [k, s] of Object.entries(M3.MOL)) { const r = N.nomear(s.m); t(`nome de ${s.nome} confere com o motor`, r.ok && sem(r.nome) === sem(s.nome), r.nome || r.motivo); }
function geomAnel(s, rot, tolA = 2.5, tolL = 0.03) {
  const c = M3.molDe(s), g = G.geometria(c.m), ar = G.aromaticas(g.atomos, g.ligacoes); let eL = 0, eA = 0;
  g.ligacoes.forEach(l => { const k = (g.atomos[l.a].el + g.atomos[l.b].el).replace("HC", "CH") + l.ordem; eL = Math.max(eL, Math.abs(D(g, l.a, l.b) - (ar.has(l) ? 1.4 : COMP[k]))); });
  g.atomos.forEach((a, i) => { if (a.el !== "C") return; const v = g.ligacoes.filter(l => l.a === i || l.b === i).map(l => l.a === i ? l.b : l.a);
    for (let x = 0; x < v.length; x++) for (let y = x + 1; y < v.length; y++) eA = Math.max(eA, Math.abs(G.anguloEm(g, v[x], i, v[y]) - G.ANGULO[a.hib])); });
  t(`3D ${rot}: comprimentos (anel)`, eL < tolL, eL); t(`3D ${rot}: ângulos (anel)`, eA < tolA, eA); t(`3D ${rot}: átomos sem se encostar`, G.menorContato(g) > 1.9, G.menorContato(g));
  return g;
}
const gCh = geomAnel(M3.MOL.cicloexano, "ciclo-hexano"), gBz = geomAnel(M3.MOL.benzeno, "benzeno"); geomAnel(M3.MOL.metilcicloexano, "metilciclo-hexano"); geomAnel(M3.MOL.tolueno, "tolueno"); geomAnel(M3.MOL.butadieno, "buta-1,3-dieno"); geomAnel(M3.MOL.isopreno, "isopreno");
geomAnel(M3.MOL.cicloexeno, "ciclo-hexeno", 8, 0.09);   // meia-cadeira: o anel força um pouco ângulos e ligações
{ const p = i => gCh.atomos[i].p, s = (a, b) => a.map((v, k) => v - b[k]), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d = (a, b) => a.reduce((q, v, k) => q + v * b[k], 0);
  const die = (a, b, c, e) => { const b1 = s(p(b), p(a)), b2 = s(p(c), p(b)), b3 = s(p(e), p(c)), n1 = cr(b1, b2), n2 = cr(b2, b3), m = cr(n1, b2.map(v => v / Math.hypot(...b2))); return Math.atan2(d(m, n2), d(n1, n2)) * 180 / Math.PI; };
  const ds = [0, 1, 2, 3, 4, 5].map(i => die(i, (i + 1) % 6, (i + 2) % 6, (i + 3) % 6)); t("ciclo-hexano em cadeira (diedros ±55° a ±60° alternados)", ds.every((x, i) => Math.abs(Math.abs(x) - 58) < 6 && Math.sign(x) !== Math.sign(ds[(i + 1) % 6])), ds.map(Math.round).join(" "));
  const q = i => gBz.atomos[i].p, nn = cr(s(q(1), q(0)), s(q(2), q(0))), L = Math.hypot(...nn);
  t("benzeno plano", gBz.atomos.every(a => Math.abs(d(s(a.p, q(0)), nn) / L) < 0.02)); }
const htmlU = UNIDADES.map(u => u.secoes.map(s => s.html).join("")).join("");
const vivos = [...htmlU.matchAll(/data-ex3d='([^']+)'/g)].map(m => JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&")));
t("unidades com exemplos vivos em 3D", vivos.length >= 35, vivos.length);
vivos.forEach((s, k) => { const c = M3.molDe(s); t(`exemplo vivo ${k + 1} tem nome`, c.ok, JSON.stringify(s)); if (c.ok && !s.m) geomOk(s, `exemplo ${c.nome}`); });
UNIDADES.forEach(u => t(`unidade ${u.n} tem moléculas vivas`, u.secoes.some(s => s.html.includes("data-ex3d"))));
t("exemplos dos carbonos P, S, T e Q", /"tipos":true/.test(htmlU.replace(/&quot;/g, '"')));
t("questões com modelo 3D depois de responder", QUESTOES_CAP.filter(q => q.m3d).length === 4);
t("resultado da rodada tem botão 3D", ler("js/rodada.js").includes("botao3D(av.cad"));
t("importmap do Three.js", html.includes('"three": "./lib/three/three.module.min.js"'));
for (const f of (sw.match(/"(lib\/three\/[^"]+)"/g) || []).map(s => s.slice(1, -1))) t(`existe ${f}`, existsSync(join(RAIZ, f)));
t("sw guarda o Three.js", sw.includes("lib/three/three.module.min.js") && sw.includes("../captura.js?v=6"));
t("captura só para administrador (captura.js)", /barra\.hidden = !ehAdmin\(\)/.test(ler("../captura.js")));
t("cap2d não carrega o Three.js", !/palco3d/.test(ler("js/cap2d.js").split("\n").filter(l => l.startsWith("import")).join("\n")));

/* 10. cadeia principal pela IUPAC 2013 (decisão de 27/12/2026): sempre a mais longa */
{
  const c13 = [
    [{ n: 5, lig: "en", pos: 1, ramos: [{ pos: 2, tam: 3 }] }, "4-metilideno-heptano"],
    [{ n: 4, lig: "en", pos: 1, ramos: [{ pos: 2, tam: 2 }] }, "3-metilidenopentano"],
    [{ n: 6, lig: "en", pos: 2, ramos: [{ pos: 3, tam: 4 }] }, "4-etilideno-octano"],
    [{ n: 6, lig: "en", pos: 1, ramos: [{ pos: 3, tam: 4 }] }, "4-eteniloctano"],
    [{ n: 6, lig: "in", pos: 1, ramos: [{ pos: 3, tam: 4 }] }, "4-etiniloctano"],
    [{ n: 8, lig: "en", pos: 1, ramos: [{ pos: 4, tam: 5 }] }, "5-(prop-2-en-1-il)decano"],
    [{ n: 6, lig: "en", pos: 1, ramos: [{ pos: 2, tam: 3 }, { pos: 4, tam: 1 }] }, "3-metil-5-metilideno-octano"],
  ];
  for (const [cad, esperado] of c13) { const r = nome(cad); t(`2013: ${esperado}`, r.ok && r.nome === esperado && r.foraDaCadeia, r.ok ? r.nome : r.motivo); }
  // quando as duas regras concordam, nada muda e não há aviso
  for (const [cad, esperado] of [[{ n: 5, lig: "en", pos: 1, ramos: [{ pos: 3, tam: 3 }] }, "3-etil-hex-1-eno"], [{ n: 6, lig: "en", pos: 2, ramos: [{ pos: 4, tam: 4 }] }, "4-etiloct-2-eno"], [{ n: 5, lig: "en", pos: 2, ramos: [{ pos: 2, tam: 1 }] }, "2-metilpent-2-eno"]]) {
    const r = nome(cad); t(`2013 igual a 1993: ${esperado}`, r.ok && r.nome === esperado && !r.foraDaCadeia, r.nome);
  }
  const r = nome(c13[0][0]);
  t("2013: cadeia principal com 7 carbonos", r.nPrincipal === 7);
  t("2013: o passo a passo explica a regra", r.passos.some(p => /IUPAC 2013/.test(p)));
  t("2013: nome certo é aceito na conferência", Q.conferirNome("4-metilideno-heptano", r).certo && Q.conferirNome("4metilidenoheptano", r).certo);
  t("2013: nome da regra de 1993 não vale, com dica da regra", !Q.conferirNome("2-propilpent-1-eno", r).certo && /2013/.test(Q.conferirNome("2-propilpent-1-eno", r).dica));
  t("2013: o OrganiLab sem a opção continua sem dar nome", !nomear(Q.montar(c13[0][0])).ok);
  t("conteúdo explica a regra de 2013", /IUPAC de 2013, a que o jogo segue/.test(ler("js/conteudo.js")));
}
/* 11. Unidade 05 em infográficos: dados conferidos */
{
  const PR = await import("../js/propriedades.js");
  const est = t0 => PR.ALC.map(([n, , tf, te]) => PR.estadoEm(t0, tf, te)).join("");
  t("25 °C: metano a butano gases, pentano a octano líquidos", est(25) === "gggglll" + "l");
  t("−190 °C: todos sólidos", est(-190) === "ssssssss");
  t("100 °C: só o octano ainda líquido", est(100) === "gggggggl", est(100));
  t("TE cresce com a cadeia", PR.ALC.every((a, k) => !k || a[3] > PR.ALC[k - 1][3]));
  const SUBN = s => s.replace(/[₀-₉]/g, d => "0123456789"["₀₁₂₃₄₅₆₇₈₉".indexOf(d)]);
  const conta = lado => { const c = {}; for (const [n, f] of lado) for (const [, el, q] of SUBN(f).matchAll(/([A-Z][a-z]?)(\d*)/g)) c[el] = (c[el] || 0) + n * (Number(q) || 1); return c; };
  for (const [k, c] of Object.entries(PR.COMB)) { const r = conta(c.reac), p = conta(c.prod);
    t(`combustão ${k}: equação balanceada`, ["C", "H", "O"].every(e => (r[e] || 0) === (p[e] || 0) && (r[e] || 0) === c.at[e]), JSON.stringify([r, p])); }
  const u5 = UNIDADES.find(u => u.id === "propriedades"), h5 = u5.secoes.map(s => s.html).join("");
  for (const [rot, re] of [["tubo de ensaio", /data-pr="agitar"/], ["termômetro", /data-pr="temp"/], ["combustão", /data-pr="comb"/], ["gráfico de densidade com texto", /pr-graf[\s\S]*aria-label="Densidade/], ["faixas do petróleo", /pr-faixa/], ["London", /pr-london/], ["ambiente", /pr-amb/], ["resumo", /pr-resumo/], ["isômeros em 3D", /data-ex3d/]])
    t(`unidade 05 tem ${rot}`, re.test(h5));
  t("todo SVG da unidade 05 tem descrição", (h5.match(/<svg/g) || []).length === (h5.match(/<svg[^>]*(aria-label|aria-hidden)/g) || []).length);
}
/* 12. PDF do capítulo e correções aprovados pelo autor (27/12/2026) */
t("PDF do capítulo publicado", /const PDF_PUBLICADO = true/.test(ler("js/app.js")));
t("o arquivo do PDF está na pasta", existsSync(join(RAIZ, "Capítulo 10 - Roletas dos Hidrocarbonetos.pdf")));
t("Sobre diz que as correções foram aprovadas", /aprovadas pelo autor/.test(ler("js/app.js")));
/* 13. menos giros repetidos na 2ª etapa */
{
  const { ROLETAS } = await import("../js/roleta.js");
  t("2ª etapa: roleta da cadeia principal vai de 3C a 8C", ROLETAS.cadeia2.setores.map(s => s.v).join() === "3,4,5,6,7,8");
  let travam = [];
  for (let n = 3; n <= 8; n++) for (const lig of ["an", "en", "in"]) for (const k of [1, 2]) {
    if (n === 3 && lig === "in" || n === 3 && lig === "en" && k === 2) continue; // tratados logo na roleta que causou
    const L = k === 1 ? [...Array(8)].map((_, a) => [a + 1]) : [...Array(64)].map((_, i) => [(i >> 3) + 1, (i & 7) + 1]);
    for (const tams of L) if (!Q.montagens({ n, lig, tams }, 1).length) travam.push(`${n}${lig}[${tams}]`);
  }
  t("2ª etapa: nenhum sorteio fica sem montagem", !travam.length, travam.slice(0, 5).join(" "));
  const longo = nome({ n: 8, lig: "an", ramos: [{ pos: 2, tam: 8 }, { pos: 7, tam: 8 }] });
  t("cadeia de 22 carbonos tem nome: 9,14-dimetildocosano", longo.ok && longo.nome === "9,14-dimetildocosano" && longo.nPrincipal === 22, longo.nome || longo.motivo);
  t("nome longo aceito na conferência", Q.conferirNome("9,14-dimetildocosano", longo).certo);
  const r = ler("js/rodada.js");
  t("propino: só a roleta 02 gira de novo", /comb\.n === 3 && comb\.lig === "in"/.test(r) && /Girar de novo a roleta 02/.test(r));
  t("propeno com dois ramos: só a roleta 03 gira de novo", /comb\.lig === "en" && s\.v === 2/.test(r));
}
console.log(`\n${ok} passaram · ${falhas} falharam`);
process.exit(falhas ? 1 : 0);
