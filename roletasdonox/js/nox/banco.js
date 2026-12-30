/* Roletas do NOX · o banco de questões: reúne as cartas, as perguntas dos níveis e dos temas, as questões do Aprender e as situações do dia a dia
   em um formato só, de múltipla escolha. A prova é uma lista de questões que cabe no link (#/simulado/CODIGO). Sem DOM. */
import { CARTAS } from "./cartas.js";
import { EXTRAS, perguntaDe, corpoDe, falaCorpo } from "./extras.js";
import { COISAS } from "./mundo.js";
import { UNIDADES } from "../conteudo.js";
import { ENEM } from "./enem.js";
import { nomeDe, sinal } from "./quimica.js";
import { sortear, NIVEIS, TEMATICAS } from "./roletas.js";
import { cifrar, decifrar, limpo } from "./oficina.js";

/* [id, nome, onde estudar] */
export const TEMAS = [["conceito", "Conceitos (questões do Aprender)", "aprender"], ["jogo", "NOX: cartas do jogo original", "aprender/3"], ["redox", "Oxidação e redução", "aprender/4"], ["pilha", "Pilhas, corrosão e eletrólise", "aprender/5"], ["dia", "Onde está o NOX?", "cotidiano"], ["enem", "Questões do ENEM", "enem"], ...TEMATICAS.map(R => [R.id, `NOX: ${R.nome}`, "aprender/3"])];
export const MAXQ = 30;

/* alternativas da pergunta de NOX: os erros mais comuns (sinal trocado, total dos átomos em vez de um, zero) e os vizinhos, em ordem numérica.
   A posição da certa varia com a pergunta (sempre a mesma para ela), para nenhuma letra ser um bom chute */
function opcoes(c){
  const v = c.certa, n = c.partes[c.alvo][1], viz = [...new Set([-v, v * n, c.carga, 0, v + 1, v - 1, v + 2, v - 2, v + 3, v - 3].filter(x => Number.isInteger(x) && Math.abs(x) <= 8 && x !== v).map(x => x || 0))], [menor, maior] = [viz.filter(x => x < v), viz.filter(x => x > v)];
  const de = Math.max(v > 0 ? 1 : 0, 3 - maior.length), ate = Math.min(v < 0 ? 2 : 3, menor.length); let h = 39; for (const l of c.id) h = (h * 31 + l.charCodeAt(0)) >>> 0; const p = de + (h >>> 4) % (ate - de + 1), L = [...menor.slice(0, p), v, ...maior.slice(0, 3 - p)].sort((a, b) => a - b); return [L.map(sinal), p];
}
const daCarta = (c, tema) => { const [A, certa] = c.A ? [c.A, c.certa] : opcoes(c); return { id: c.id, tema, mult: c.mult, q: perguntaDe(c), corpo: corpoDe(c), fala: falaCorpo(c), onde: c.onde || "", A, certa, passos: c.conta.passos }; };
/* a fórmula escrita pelo professor, no formato do banco (sala ao vivo) */
export const daPropria = c => daCarta(c, "jogo");
/* esta questão, na unidade, depende da anterior; no banco ela aparece sozinha */
const INTEIRA = { "un4-2": "Em 2 Mg + O₂ → 2 MgO, quem é o agente oxidante?" }, M_ = t => t[0].toUpperCase() + t.slice(1);
export const BANCO = [
  ...UNIDADES.flatMap((U, i) => U.q.map(([q, A, certa, x], k) => { const id = `un${i + 1}-${k + 1}`; return { id, tema: "conceito", mult: 1, q: INTEIRA[id] || q, corpo: "", fala: "", onde: "", A, certa, passos: [x] }; })),
  ...[...new Map(CARTAS.filter(c => c.cor !== "vermelho").reverse().map(c => [c.chave, c])).values()].reverse().map(c => daCarta(c, "jogo")),
  ...NIVEIS.flatMap(R => EXTRAS.filter(c => c.monte.startsWith(R.id + ":")).map(c => daCarta(c, R.id))),
  ...COISAS.map(c => ({ id: `dia-${c.id}`, tema: "dia", mult: 2, q: "Qual elemento se oxida?", corpo: c.eq, fala: c.eq, onde: c.nome + ".", A: c.opcoes.map(e => e ? `${M_(nomeDe(e))} (${e})` : "Nenhum: os NOX não mudam"), certa: c.opcoes.indexOf(c.certa), passos: c.frases })),
  ...ENEM,
  ...TEMATICAS.flatMap(R => EXTRAS.filter(c => c.monte.startsWith(R.id + ":")).map(c => daCarta(c, R.id)))
];
export const porId = new Map(BANCO.map(x => [x.id, x]));
export const filtrar = (temas, valores = [1, 2, 3]) => BANCO.filter(x => temas.includes(x.tema) && valores.includes(x.mult));

const mistura = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = sortear(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const conteudoDe = x => x.corpo || x.q;
/* sorteia n questões, uma de cada assunto por vez, e evita repetir a mesma fórmula ou reação enquanto houver outra */
export function sortearProva(temas, valores, n, ja = []){
  const montes = mistura(temas).map(t => mistura(filtrar([t], valores)).filter(x => !ja.includes(x.id))).filter(L => L.length), usados = new Set(ja.map(id => conteudoDe(porId.get(id)))), S = [];
  while (S.length < n && montes.some(L => L.length)) for (const L of montes) { if (S.length >= n || !L.length) continue; const k = Math.max(0, L.findIndex(x => !usados.has(conteudoDe(x)))), [x] = L.splice(k, 1); usados.add(conteudoDe(x)); S.push(x.id); }
  return S;
}
export const codigoProva = (nome, ids) => cifrar([1, limpo(nome, 60), ids]);
/* lê o link: { nome, questoes, sumiram }. Uma questão que saiu do banco é avisada, e não trocada em silêncio */
export function lerProva(codigo){
  let d; try { if (String(codigo).length > 3000) throw 0; d = decifrar(codigo); } catch (e) { throw new Error("O link deste simulado está incompleto ou foi alterado."); }
  if (!Array.isArray(d) || d[0] !== 1 || !Array.isArray(d[2])) throw new Error("O link deste simulado não é válido.");
  const ids = [...new Set(d[2].slice(0, MAXQ))], questoes = ids.map(i => porId.get(i)).filter(Boolean); if (!questoes.length) throw new Error("Este simulado não tem nenhuma questão que exista no banco.");
  return { nome: limpo(d[1], 60) || "Simulado", questoes, sumiram: ids.length - questoes.length };
}
/* confere as respostas (Map id → alternativa): total e acertos por assunto */
export function corrigir(questoes, resp){
  const temas = new Map(); let certas = 0; for (const x of questoes) { const ok = resp.get(x.id) === x.certa, t = temas.get(x.tema) || { c: 0, n: 0 }; t.n++; if (ok) { t.c++; certas++; } temas.set(x.tema, t); }
  return { certas, total: questoes.length, temas: TEMAS.filter(t => temas.has(t[0])).map(([id, nome, rota]) => ({ id, nome, rota, ...temas.get(id) })) };
}
