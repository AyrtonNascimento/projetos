/* OxiNomes · Laboratório de Nomenclatura, a parte de cálculo (sem DOM): lê a estrutura, acha a cadeia principal, numera e escreve o nome passo a passo.
   Só cobre as moléculas do baralho. scripts/testes.mjs confere que o nome escrito aqui é sempre o do motor do OrganiLab, que está em moleculas.js. */
import { MOL } from "./moleculas.js"; import { FUNCOES7 } from "./cartas.js"; import { PRE, partes, PAPEL, SINAL } from "./partes.js"; import { motivos } from "./desafio.js"; import { embaralhar } from "./motor.js";
export const RAIZ = Object.fromEntries(Object.entries(PRE).map(([a, b]) => [b, a])), POR = ["", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito"];
const RAMO = { 1: "metil", 2: "etil", 3: "propil" }, cb = n => `${POR[n]} ${n === 1 ? "carbono" : "carbonos"}`;
const G0 = new Map();
export function grafo(k){ if (G0.has(k)) return G0.get(k); const m = MOL[k], el = m.a.map(a => a[0] || "C"), v = el.map(() => []); m.l.forEach(([a, b, o]) => { v[a].push([b, o]); v[b].push([a, o]); }); const g = { el, v, f: m.f, anel: m.an[0] || null, C: el.flatMap((e, i) => e === "C" ? [i] : []) };
  const dO = i => v[i].some(([j, o]) => el[j] === "O" && o === 2);
  if (m.f === "eter") g.O = el.indexOf("O"); else if (m.f === "ester") { g.fc = g.C.find(dO); g.O = v[g.fc].find(([j, o]) => el[j] === "O" && o === 1)[0]; } else g.fc = m.f === "alcool" || m.f === "fenol" ? g.C.find(i => v[i].some(([j]) => el[j] === "O")) : g.C.find(dO);
  g.dupla = g.C.filter(i => v[i].some(([j, o]) => o === 2 && el[j] === "C")); G0.set(k, g); return g; }
/* os carbonos alcançados a partir de i sem voltar por "de" */
export function lado(g, i, de){ const S = new Set([i]), f = [i]; while (f.length) for (const [j] of g.v[f.pop()]) if (j !== de && g.el[j] === "C" && !S.has(j)) { S.add(j); f.push(j); } return S; }
export const lados = k => { const g = grafo(k); return g.v[g.O].map(([i]) => lado(g, i, g.O)).sort((a, b) => a.size - b.size); };
/* todos os caminhos de carbonos que passam pelo carbono da função */
export function cadeias(k){ const g = grafo(k), L = []; const vai = (c) => { if (c.length === 1 || c[0] < c.at(-1)) if (c.includes(g.fc)) L.push([...c]); for (const [j] of g.v[c.at(-1)]) if (g.el[j] === "C" && !c.includes(j)) vai([...c, j]); }; g.C.forEach(i => vai([i])); return L; }
/* numeros: carbono → número. Junta ramos iguais e põe em ordem alfabética */
function ramosDe(g, ordem){ const num = new Map(ordem.map((i, p) => [i, p + 1])), R = []; for (const i of ordem) for (const [j] of g.v[i]) if (g.el[j] === "C" && !num.has(j)) R.push([num.get(i), RAMO[lado(g, j, i).size]]); return R; }
export const escreveRamos = R => ["etil", "metil", "propil"].flatMap(t => { const p = R.filter(r => r[1] === t).map(r => r[0]).sort((a, b) => a - b); return p.length ? [`${p.join(",")}-${p.length > 1 ? "di" : ""}${t}`] : []; });
const junta = (r, mae) => r.length ? r.join("-") + (/^h/.test(mae) ? "-" : "") + mae : mae;
/* o nome que sai de uma cadeia numerada nesta ordem */
export function nomeDaOrdem(k, ordem){ const g = grafo(k), n = ordem.length, pos = ordem.indexOf(g.fc) + 1, R = ramosDe(g, ordem), r = escreveRamos(R); let mae;
  if (g.f === "fenol") return { pos, R, r, nome: junta(r, "fenol") };
  const q = ordem.findIndex((i, p) => g.v[i].some(([j, o]) => o === 2 && j === ordem[p + 1])) + 1, liga = q ? `-${q}-en` : "an";
  mae = RAIZ[n] + liga + { alcool: `-${pos}-ol`, cetona: `-${pos}-ona`, aldeido: "al", acido: "oico" }[g.f]; return { pos, R, r, dupla: q, nome: (g.f === "acido" ? "ácido " : "") + junta(r, mae) }; }
const menor = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? 0) - (b[i] ?? 0); if (d) return d; } return 0; };
const melhorPonta = (k, c) => { const L = [c, [...c].reverse()].map(o => ({ o, ...nomeDaOrdem(k, o) })); return L.sort((a, b) => a.pos - b.pos || (a.dupla || 0) - (b.dupla || 0) || menor(a.R.map(r => r[0]), b.R.map(r => r[0])))[0]; };
/* confere a cadeia escolhida pelo estudante (lista de carbonos, em qualquer ordem) */
export function conferirCadeia(k, sel){
  const g = grafo(k), S = new Set(sel); if (!S.size) return { ok: false, t: "Escolha os carbonos da cadeia antes de conferir." };
  const L = cadeias(k), c = L.find(x => x.length === S.size && x.every(i => S.has(i))), max = Math.max(...L.map(x => x.length));
  if (!S.has(g.fc)) return { ok: false, t: `Falta o carbono do grupo funcional. A cadeia principal ${g.f === "acido" ? "começa no carbono da carboxila" : g.f === "aldeido" ? "começa no carbono do CHO" : `passa pelo carbono ${g.f === "alcool" ? "do OH" : "do C=O"}`}.` };
  if (!c) return { ok: false, t: "Os carbonos escolhidos não formam um caminho só. A cadeia não pula carbono nem se divide: o que sobra dos lados é ramo." };
  if (g.dupla.some(i => !S.has(i))) return { ok: false, t: "A cadeia principal também precisa passar pela ligação dupla entre carbonos." };
  if (c.length < max) return { ok: false, t: `Esse caminho tem ${cb(c.length)}. Existe um mais comprido que também passa pelo grupo funcional.` };
  const m = melhorPonta(k, c); return m.nome === MOL[k].nome ? { ok: true, ordem: m.o } : { ok: false, t: "O tamanho está certo, mas há outra cadeia do mesmo tamanho com mais ramos. Escolha a que tem mais ramos." };
}
export const cadeiaCerta = k => cadeias(k).map(c => conferirCadeia(k, c)).find(r => r.ok).ordem;
export function conferirLado(k, sel){ const g = grafo(k), S = new Set(sel), L = lados(k), igual = X => X.size === S.size && [...X].every(i => S.has(i)); if (!S.size) return { ok: false, t: "Escolha os carbonos de um lado do oxigênio." };
  if (g.f === "ester") { const X = L.find(x => x.has(g.fc)); return igual(X) ? { ok: true } : { ok: false, t: !S.has(g.fc) ? "Esse não é o lado do C=O. Comece pelo carbono que tem a dupla com o oxigênio." : [...S].some(i => !X.has(i)) ? "Você passou para o outro lado do oxigênio. Pare no carbono do C=O." : "Faltou carbono. Vá do C=O até o fim desse lado." }; }
  if (igual(L[0]) || (L[0].size === L[1].size && igual(L[1]))) return { ok: true }; return { ok: false, t: igual(L[1]) ? (g.anel ? "Esse é o lado do anel, que dá o nome principal. O “oxi” vem do outro lado." : "Esse é o lado com mais carbonos, que dá o nome principal. O “oxi” vem do menor.") : [L[0], L[1]].some(X => [...S].every(i => X.has(i))) ? "Escolha todos os carbonos do lado menor, e só eles." : "Você misturou os dois lados. O oxigênio separa um do outro." }; }
export const ladoCerto = k => { const g = grafo(k), L = lados(k); return [...(g.f === "ester" ? L.find(x => x.has(g.fc)) : L[0])]; };
/* as formas de numerar o anel do fenol: começando em i, para um lado ou para o outro */
const voltaAnel = (A, i, d) => Array.from({ length: 6 }, (_, p) => A[(A.indexOf(i) + d * p + 12) % 6]);
export function anelCerto(k){ const g = grafo(k); return [1, -1].map(d => voltaAnel(g.anel, g.fc, d)).find(o => nomeDaOrdem(k, o).nome === MOL[k].nome); }
/* um erro comum de quem dá o nome a esta molécula: { nome, ex } */
export function erroTipico(k){
  const g = grafo(k), m = MOL[k];
  if (g.f === "ester") { const [a, b] = [ladoCerto(k).length, lados(k).find(x => !x.has(g.fc)).size]; return { nome: a === b ? `${RAIZ[a + 1]}anoato de ${RAIZ[b]}ila` : `${RAIZ[b]}anoato de ${RAIZ[a]}ila`, ex: a === b ? `O lado do C=O tem ${cb(a)}: “${RAIZ[a]}anoato”.` : `Os lados foram trocados. O do C=O tem ${cb(a)} e dá o “${RAIZ[a]}anoato”.` }; }
  if (g.f === "eter") { const L = lados(k), a = L[0].size, b = L[1].size; return g.anel ? { nome: `${RAIZ[a - 1]}oxibenzeno`, ex: `O lado fora do anel tem ${cb(a)}: “${RAIZ[a]}oxi”.` } : a === b ? { nome: `${RAIZ[a]}oxi${RAIZ[a + 1]}ano`, ex: `Os dois lados têm ${cb(a)}.` } : { nome: `1-${RAIZ[b]}oxi${/^h/.test(RAIZ[a]) ? "-" : ""}${RAIZ[a]}ano`.replace(/^1-(?=.*oxi(met|et)ano)/, ""), ex: `O lado maior, com ${cb(b)}, dá o nome principal. O “oxi” vem do lado menor.` }; }
  if (g.f === "fenol") { const o = [1, -1].map(d => nomeDaOrdem(k, voltaAnel(g.anel, g.fc, d))).find(x => x.nome !== m.nome); return o ? { nome: o.nome, ex: "O anel foi numerado pelo lado que dá números maiores. O OH fica no 1, e os ramos recebem os menores números possíveis." } : { nome: "3-metilfenol", ex: "O metil está do outro lado do anel, no carbono 4, contando a partir do OH." }; }
  const c = cadeiaCerta(k), n = c.length, inv = nomeDaOrdem(k, [...c].reverse());
  if (g.f === "alcool" || g.f === "cetona") return inv.nome !== m.nome ? { nome: inv.nome, ex: `A contagem começou pela ponta errada. ${g.f === "alcool" ? "O OH" : "A carbonila"} fica no carbono ${nomeDaOrdem(k, c).pos}, e não no ${inv.pos}.` } : { nome: m.nome.replace("dimetil", "metil"), ex: "São dois metis, um para cada número. Falta o “di”." };
  const R = nomeDaOrdem(k, c); if (!R.r.length) return { nome: m.nome.replace(RAIZ[n], RAIZ[n - 1]), ex: `O carbono ${g.f === "acido" ? "da carboxila" : "do CHO"} também conta: são ${cb(n)}.` };
  return { nome: junta(escreveRamos(R.R.map(([p, t]) => [p - 1, t])), m.nome.replace("ácido ", "").replace(/^.*(metil|etil|propil)-?/, "")).replace(/^/, g.f === "acido" ? "ácido " : "").replace("-2-en", "-1-en"), ex: `A contagem começa no carbono ${g.f === "acido" ? "da carboxila" : "do CHO"}, que é o 1. ${R.R.length > 1 ? `Os ramos estão nos carbonos ${R.R.map(x => x[0]).join(" e ")}` : `O ramo está no carbono ${R.R[0][0]}`}${R.dupla ? `, e a dupla começa no ${R.dupla}` : ""}.` };
}
/* uma pergunta de alternativas: a certa e as erradas, cada uma com a sua explicação */
const op = (certa, erradas, r) => embaralhar([{ t: certa, ok: true }, ...erradas.filter((e, i, L) => e[0] !== certa && L.findIndex(x => x[0] === e[0]) === i).slice(0, 3).map(([t, ex]) => ({ t, ok: false, ex }))], r);
const tam = (n, fazer) => [n - 1, n + 1, n + 2].filter(x => x > 0 && x < 9).map(x => [fazer(x), `“${RAIZ[x]}” são ${cb(x)}. Conte de novo os carbonos destacados.`]);
/* os passos para dar nome à estrutura k. tipo: op (texto), num (desenhos numerados), toque (carbonos) ou montar (peças) */
export function passos(k, r = Math.random){
  const m = MOL[k], g = grafo(k), f = g.f, P = [], grupo = { alcool: "do OH", cetona: "do C=O", aldeido: "do CHO", acido: "da carboxila" }[f];
  P.push({ id: "funcao", nome: "Função", tipo: "op", t: "Que função é esta?", op: motivos(f, r).map(x => ({ t: FUNCOES7[x].nome, ok: x === f, ex: `Não é ${FUNCOES7[x].um}. Para ser, faltaria isto: ${FUNCOES7[x].porque.toLowerCase().replace("(oh)", "(OH)").replace("(c=o)", "(C=O)")}` })), certo: `${FUNCOES7[f].porque} ${SINAL[f]}` });
  const ramos = (R, ordem) => { const L = escreveRamos(R); if (!L.length) return; const T = x => x.join(" e "), outro = R.map(([p, t]) => [p, t === "metil" ? "etil" : "metil"]), mais = R.map(([p, t]) => [p + 1, t]), menos = R.every(x => x[0] > 1) ? R.map(([p, t]) => [p - 1, t]) : null, sem = L.some(x => /-di/.test(x)) ? L.map(x => x.replace("-di", "-")) : null, trocado = L.length > 1 ? R.map(([p], i) => [p, R[(i + 1) % R.length][1]]) : null;
    P.push({ id: "ramos", nome: "Ramos", tipo: "op", t: "Que ramos há, e em que carbonos?", ordem, op: op(T(L), [...(sem ? [[T(sem), "São dois ramos iguais. Cada um tem o seu número, e o nome leva “di”."]] : []), ...(trocado ? [[T(escreveRamos(trocado)), "Os números foram trocados entre os ramos."]] : []), [T(escreveRamos(outro)), "O tamanho do ramo está trocado: metil tem um carbono, etil tem dois e propil tem três."], [T(escreveRamos(mais)), "A posição não é essa. Olhe o número do carbono em que o ramo está preso."], ...(menos ? [[T(escreveRamos(menos)), "A posição não é essa. Olhe o número do carbono em que o ramo está preso."]] : [])], r), certo: `${L.length > 1 ? "Os ramos vêm em ordem alfabética, e o “di” não conta." : R.length > 1 ? "Dois ramos iguais: dois números e o prefixo “di”." : "O número diz em que carbono o ramo está preso."}` }); };
  if (f === "ester") { const a = ladoCerto(k).length, b = lados(k).find(x => !x.has(g.fc)).size;
    P.push({ id: "lado", nome: "Lado do C=O", tipo: "toque", t: "Toque nos carbonos do lado do C=O.", conferir: s => conferirLado(k, s), resposta: () => ladoCerto(k), certo: "O oxigênio de ligação simples separa os dois lados. O carbono do C=O conta neste." });
    P.push({ id: "oato", nome: "Primeira parte", tipo: "op", marca: () => ladoCerto(k), t: "Como fica o nome deste lado?", op: op(`${RAIZ[a]}anoato`, [...tam(a, x => `${RAIZ[x]}anoato`).slice(0, 2), [`${RAIZ[a]}ila`, "O final “ila” é do outro lado, o que está preso ao oxigênio de ligação simples."]], r), certo: `São ${cb(a)}: “${RAIZ[a]}”, com o final “anoato”.` });
    P.push({ id: "ila", nome: "Segunda parte", tipo: "op", marca: () => [...lados(k).find(x => !x.has(g.fc))], t: "E o outro lado, depois do “de”?", op: op(`${RAIZ[b]}ila`, [...tam(b, x => `${RAIZ[x]}ila`).slice(0, 2), [`${RAIZ[b]}anoato`, "O final “anoato” é do lado do C=O."]], r), certo: `São ${cb(b)}: “${RAIZ[b]}ila”.` }); }
  else if (f === "eter") { const [A, B] = lados(k), a = A.size, b = B.size, outro = g.anel ? "benzeno" : `${RAIZ[b]}ano`;
    P.push({ id: "lado", nome: "Lado menor", tipo: "toque", t: g.anel ? "Toque nos carbonos do lado que não é o anel." : a === b ? "Os dois lados são iguais. Toque nos carbonos de um deles." : "Toque nos carbonos do lado menor do oxigênio.", conferir: s => conferirLado(k, s), resposta: () => ladoCerto(k), certo: "Este lado, junto com o oxigênio, vira o “oxi” do nome." });
    P.push({ id: "oxi", nome: "O “oxi”", tipo: "op", marca: () => ladoCerto(k), t: "Como se chama este lado com o oxigênio?", op: op(`${RAIZ[a]}oxi`, [...tam(a, x => `${RAIZ[x]}oxi`).slice(0, 2), [`${RAIZ[a]}anol`, "O final “ol” é de álcool. Aqui o oxigênio está entre dois carbonos, sem hidrogênio."]], r), certo: `São ${cb(a)}: “${RAIZ[a]}oxi”.` });
    P.push({ id: "mae", nome: "Nome principal", tipo: "op", marca: () => [...B], t: "E o outro lado, que dá o nome principal?", op: op(outro, g.anel ? [["hexano", "São seis carbonos, mas em um anel aromático: não é uma cadeia aberta."], ["fenol", "Para ser fenol, o oxigênio do anel teria de estar com um hidrogênio."]] : [...tam(b, x => `${RAIZ[x]}ano`).slice(0, 2), [`${RAIZ[b]}oxi`, "Só um dos lados leva o “oxi”."]], r), certo: g.anel ? "O anel aromático de seis carbonos é o benzeno." : `São ${cb(b)}, só com ligações simples: “${RAIZ[b]}ano”.` });
    if (/^1-/.test(m.nome)) P.push({ id: "pos", nome: "Posição", tipo: "op", marca: () => [...B], t: `Em que carbono do ${outro} está o oxigênio?`, op: op("No carbono 1", [["No carbono 2", "O oxigênio está preso ao carbono da ponta, e não ao seguinte."], [`No carbono ${b}`, `Contando por essa ponta daria ${b}. Vale sempre o menor número.`]], r), certo: "O oxigênio está na ponta. Pelo menor número, é o carbono 1." }); }
  else if (f === "fenol") { const c = anelCerto(k), i = g.anel.indexOf(c[0]), V = [voltaAnel(g.anel, c[0], 1), voltaAnel(g.anel, c[0], -1), ...[1, 2, 3].flatMap(d => [1, -1].map(s => voltaAnel(g.anel, g.anel[(i + d) % 6], s)))], E = V.filter((o, x) => x > 1 || nomeDaOrdem(k, o).nome !== m.nome).sort((a, b) => (b[0] === c[0]) - (a[0] === c[0])).slice(0, 2);
    P.push({ id: "numero", nome: "Numeração", tipo: "num", t: "Qual anel está numerado do jeito certo?", op: embaralhar([{ ordem: c, ok: true }, ...E.map(o => ({ ordem: o, ok: false, ex: o[0] === c[0] ? `O OH está no 1, mas a volta foi para o lado que dá números maiores: ficaria ${nomeDaOrdem(k, o).nome}.` : "O número 1 é o carbono que tem o OH." }))], r), certo: "O OH fica no carbono 1, e a volta segue para o lado que dá os menores números aos ramos." }); ramos(nomeDaOrdem(k, c).R, c); }
  else { const c = cadeiaCerta(k), n = c.length, N = nomeDaOrdem(k, c), inv = [...c].reverse(), I = nomeDaOrdem(k, inv), q = N.dupla;
    P.push({ id: "cadeia", nome: "Cadeia", tipo: "toque", t: "Toque nos carbonos da cadeia principal.", dica: `É o caminho mais comprido que passa pelo carbono ${grupo}${q ? " e pela dupla" : ""}.`, conferir: s => conferirCadeia(k, s), resposta: () => c, certo: `A cadeia principal tem ${cb(n)}.` });
    P.push({ id: "prefixo", nome: "Carbonos", tipo: "op", marca: () => c, t: "Que prefixo mostra o tamanho da cadeia?", op: op(RAIZ[n], tam(n, x => RAIZ[x]), r), certo: `“${RAIZ[n][0].toUpperCase()}${RAIZ[n].slice(1)}” são ${cb(n)}.` });
    P.push({ id: "ligacao", nome: "Ligações", tipo: "op", marca: () => c, t: "Que ligações há entre os carbonos da cadeia?", op: [{ t: "Só simples: “an”", ok: !q, ex: "Há uma dupla entre dois carbonos da cadeia. Procure as duas linhas lado a lado." }, { t: "Há uma dupla: “en”", ok: !!q, ex: "A dupla do C=O não conta aqui: ela é do grupo funcional. Entre os carbonos, só há ligações simples." }].map((o, i) => o.ok || q || i === 0 || ["cetona", "aldeido", "acido"].includes(f) ? o : { ...o, ex: "Não há duas linhas lado a lado entre os carbonos desta cadeia." }), certo: q ? "Uma dupla entre carbonos: “en”." : "Só ligações simples entre os carbonos: “an”." });
    if (n > 1 && (I.nome !== N.nome || ["aldeido", "acido"].includes(f))) P.push({ id: "numero", nome: "Numeração", tipo: "num", t: "Por qual ponta começa a contagem?", op: embaralhar([{ ordem: c, ok: true }, { ordem: inv, ok: false, ex: ["aldeido", "acido"].includes(f) ? `O carbono ${grupo} é sempre o número 1.` : N.pos !== I.pos ? `Por essa ponta, o carbono ${grupo} fica no ${I.pos}. Pela outra, fica no ${N.pos}, que é menor.` : `Os dois lados dão o mesmo número ao grupo. O desempate são os ramos: por essa ponta, o nome seria ${I.nome}.` }], r), certo: ["aldeido", "acido"].includes(f) ? `O carbono ${grupo} é sempre o 1, e por isso o número dele não aparece no nome.` : `O carbono ${grupo} fica com o menor número: ${N.pos}.` });
    ramos(N.R, c); }
  const L = partes(m.nome).filter(x => x[1]).map(x => x[0].trim()), sobra = ["ol", "al", "ona", "oico", "oxi", "oato", "ila"].filter(x => !L.includes(x)), pre = Object.keys(PRE).filter(x => !L.includes(x));
  P.push({ id: "montar", nome: "O nome", tipo: "montar", t: "Agora junte as partes, na ordem.", pecas: embaralhar([...L, embaralhar(sobra, r)[0], ...(f === "fenol" ? [] : [embaralhar(pre, r)[0]])], r), certo: m.nota });
  return P;
}
/* confere as peças escolhidas. Devolve { ok, t, i }: i é a primeira peça fora do lugar */
export function conferirPecas(k, sel){
  const L = partes(MOL[k].nome).filter(x => x[1]).map(([t, p]) => [t.trim(), p]), i = sel.findIndex((t, n) => t !== L[n]?.[0]);
  if (i < 0) return sel.length === L.length ? { ok: true } : { ok: false, i: sel.length, t: sel.length ? `Até aqui está certo. Ainda falta: ${PAPEL[L[sel.length][1]][0].toLowerCase()}.` : "Toque nas partes para montar o nome." };
  if (i >= L.length) return { ok: false, i, t: `O nome já estava completo antes de “${sel[i]}”.` };
  const [, p] = L[i], onde = i ? `Depois de “${sel[i - 1]}”` : "No começo", dir = { func: i || MOL[k].f !== "acido" ? "vem a parte que mostra a função" : "vem a palavra “ácido”", cad: "vem o prefixo dos carbonos", lig: "vem a parte das ligações, “an” ou “en”", pos: "vem um número, que diz a posição", ramo: "vem o nome do ramo", anel: "vem o anel" }[p];
  return { ok: false, i, t: `${onde}, ${dir}${partes(MOL[k].nome).some(x => x[0].trim() === sel[i]) && !/^\d/.test(sel[i]) ? `. “${sel[i]}” entra em outro lugar` : ""}.` };
}
/* do nome ao desenho: a molécula que o estudante monta. E = { anel, n, dupla, c: { 1: ["OH", "=O", "metil", …] } } */
export const GRUPOS = [["OH", "–OH", 1, "hidroxila"], ["=O", "=O", 2, "oxigênio com dupla"], ["metil", "–CH₃", 1, "metil"], ["etil", "–C₂H₅", 1, "etil"], ["propil", "–C₃H₇", 1, "propil"], ["O1", "–O–CH₃", 1, "oxigênio com um carbono"], ["O2", "–O–C₂H₅", 1, "oxigênio com dois carbonos"], ["O3", "–O–C₃H₇", 1, "oxigênio com três carbonos"], ["O4", "–O–C₄H₉", 1, "oxigênio com quatro carbonos"]];
const VAL = Object.fromEntries(GRUPOS.map(g => [g[0], g[2]]));
export const usadas = (E, i) => (E.anel ? 3 : (i > 1) + (i < E.n) + (E.dupla === i || E.dupla === i - 1 && E.dupla > 0 ? 1 : 0)) + (E.c[i] || []).reduce((s, x) => s + VAL[x], 0);
export const cabe = (E, i, g) => usadas(E, i) + VAL[g] <= 4;
export function molecula2d(E){
  const at = [], li = [], numeros = {}, R = Math.PI / 180, por = (el, x, y) => at.push({ el, x, y }) - 1;
  if (E.anel) for (let i = 0; i < 6; i++) numeros[por("C", Math.cos((60 * i - 90) * R), Math.sin((60 * i - 90) * R))] = i + 1; else for (let i = 0; i < E.n; i++) numeros[por("C", i * 0.866, i % 2 ? -0.5 : 0)] = i + 1;
  for (let i = 0; i < (E.anel ? 6 : E.n - 1); i++) li.push({ a: i, b: E.anel ? (i + 1) % 6 : i + 1, ordem: E.anel ? 2 - i % 2 : E.dupla === i + 1 ? 2 : 1 });
  /* cada átomo novo vai para o lugar mais livre, longe dos que já existem */
  const pende = (i, el, ordem = 1) => { const a = at[i], V = li.filter(l => l.a === i || l.b === i).map(l => at[l.a === i ? l.b : l.a]), ang = V.map(v => Math.atan2(v.y - a.y, v.x - a.x) / R); let m = null;
    for (let g = -180; g < 180; g += 15) { const abre = Math.min(180, ...ang.map(b => Math.abs(((g - b + 540) % 360) - 180))); if (abre < 58) continue; const x = a.x + Math.cos(g * R), y = a.y + Math.sin(g * R), d = Math.min(3, ...at.filter((_, j) => j !== i).map(b => Math.hypot(b.x - x, b.y - y))), nota = d + (V.length === 1 ? -Math.abs(abre - 120) / 60 : abre / 200); if (!m || nota > m.nota + 1e-6) m = { nota, x, y }; }
    m = m || { x: a.x, y: a.y + 1 }; const j = por(el, m.x, m.y); li.push({ a: i, b: j, ordem }); return j; }, fila = (i, n) => { for (let q = 0; q < n; q++) i = pende(i, "C"); };
  for (const p of Object.keys(E.c).map(Number).sort((a, b) => a - b)) if (p <= (E.anel ? 6 : E.n)) for (const x of E.c[p]) { const i = p - 1; if (x === "OH") pende(i, "O"); else if (x === "=O") pende(i, "O", 2); else if (/^O\d/.test(x)) fila(pende(i, "O"), +x[1]); else fila(i, { metil: 1, etil: 2, propil: 3 }[x]); }
  return { atomos: at, ligacoes: li, numeros };
}
/* a montagem certa de k, para mostrar a resposta e para os testes */
export function montagem(k){
  const g = grafo(k), E = { anel: false, n: 1, dupla: 0, c: {} }, poe = (p, x) => (E.c[p] = E.c[p] || []).push(x);
  if (g.f === "eter") { const [A, B] = lados(k); if (g.anel) E.anel = true, E.n = 6; else E.n = B.size; poe(1, "O" + A.size); return E; }
  if (g.f === "ester") { E.n = ladoCerto(k).length; poe(1, "=O"); poe(1, "O" + lados(k).find(x => !x.has(g.fc)).size); return E; }
  const c = g.f === "fenol" ? anelCerto(k) : cadeiaCerta(k), N = nomeDaOrdem(k, c); E.anel = g.f === "fenol"; E.n = c.length; E.dupla = N.dupla || 0; if (g.f !== "alcool" && g.f !== "fenol") poe(N.pos, "=O"); if (g.f !== "cetona" && g.f !== "aldeido") poe(N.pos, "OH"); N.R.forEach(([p, t]) => poe(p, t)); return E;
}
/* compara o que foi montado (nome dado pelo motor) com o nome pedido */
export function compararMontagem(k, feito, fs){
  const m = MOL[k]; if (feito === m.nome) return { ok: true };
  if (!fs.length) return { ok: false, t: "Ainda não há grupo com oxigênio. Olhe para a parte do nome que mostra a função." };
  if (fs.length > 1 || fs[0] !== m.f) return { ok: false, t: `O nome pedido é de ${FUNCOES7[m.f].art} ${FUNCOES7[m.f].um}. ${SINAL[m.f]} ${FUNCOES7[m.f].porque}` };
  let A, B; try { A = partes(feito); } catch (e) { return { ok: false, t: "A função está certa. Compare os ramos e o tamanho da cadeia com as partes do nome." }; } B = partes(m.nome); const so = (L, p) => L.filter(x => x[1] === p).map(x => x[0]).join(" "), dif = p => so(A, p) !== so(B, p);
  if (dif("cad")) return { ok: false, t: `A função está certa. Confira os carbonos: ${B.filter(x => x[1] === "cad").map(([t]) => `“${t}” são ${cb(PRE[t])}`).join(", e ")}.` };
  if (dif("lig")) return { ok: false, t: /en/.test(so(B, "lig")) ? "Falta a dupla entre dois carbonos: o nome tem “en”." : "O nome tem “an”: só ligações simples entre os carbonos." };
  if (dif("ramo")) return { ok: false, t: "A função e a cadeia estão certas. Confira quais são os ramos." };
  return { ok: false, t: "As peças estão certas, mas há uma no lugar errado. Confira os números do nome." };
}
