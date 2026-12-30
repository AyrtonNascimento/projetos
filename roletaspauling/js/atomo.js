/* Roletas Pauling Digital · regras da estrutura eletrônica. Sem DOM: os testes rodam no Node.
   Os 118 elementos vêm da base do Dominó Inorgânico. As configurações foram comparadas em 30/12/2026 com o NIST
   (Z = 1 a 108) e com a tabela do PubChem (Z = 1 a 118). */
import { TABELA, POR_SIMBOLO, CATEGORIAS, ESTADOS, CAMADAS, SUBNIVEIS, posicao, distribuicao } from "../../dominoinorganico/js/tabela.js";
export { TABELA, POR_SIMBOLO, CATEGORIAS, ESTADOS, CAMADAS, SUBNIVEIS, posicao };

export const TIPOS = ["s", "p", "d", "f"], CAP = { s: 2, p: 6, d: 10, f: 14 }, ELE = { s: 0, p: 1, d: 2, f: 3 };
export const NOME_COR = { s: "azul", p: "vermelho", d: "verde", f: "laranja" };
/* subníveis que algum elemento conhecido ocupa no estado fundamental: são as faixas de cor da roleta 01 original */
export const OCUPADOS = { 1: "s", 2: "sp", 3: "spd", 4: "spdf", 5: "spdf", 6: "spd", 7: "sp" };
/* todos os que cabem na teoria (ℓ < n), sem passar de f */
export const TEORICOS = { 1: "s", 2: "sp", 3: "spd", 4: "spdf", 5: "spdf", 6: "spdf", 7: "spdf" };
export const elemento = z => TABELA[z - 1];
const SOB = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const sob = n => String(n).split("").map(d => SOB[d]).join("");
export const capDe = sub => CAP[sub[1]];

/* "existe", "teorico" (cabe na teoria, mas nenhum elemento conhecido usa) ou "impossivel" (ℓ ≥ n) */
export function situacao(n, t){ return OCUPADOS[n].includes(t) ? "existe" : ELE[t] < n ? "teorico" : "impossivel"; }

/* ordem do diagrama: devolve { "1s": 2, ... } para e elétrons */
export function peloDiagrama(e){ const o = {}; let r = e; for (const s of SUBNIVEIS) { if (r <= 0) break; o[s] = Math.min(capDe(s), r); r -= o[s]; } return o; }
/* estado fundamental medido (ou previsto, de Z = 109 em diante) */
export const fundamental = z => Object.fromEntries(distribuicao(z).subniveis);
export const temExcecao = z => distribuicao(z).excecao;
export const prevista = z => z >= 109;
export const total = c => Object.values(c).reduce((a, b) => a + b, 0);
/* número de elétrons do átomo cujo último subnível, pelo diagrama, é sub com k elétrons. null: nenhum elemento conhecido */
export function terminaEm(sub, k){ const i = SUBNIVEIS.indexOf(sub); if (i < 0 || k < 1 || k > capDe(sub)) return null; const z = SUBNIVEIS.slice(0, i).reduce((a, s) => a + capDe(s), 0) + k; return z <= 118 ? z : null; }
export const ultimo = e => { let r = e; for (const s of SUBNIVEIS) { if (r <= capDe(s)) return [s, r]; r -= capDe(s); } return null; };

const porNivel = (a, b) => a[0] - b[0] || ELE[a[1]] - ELE[b[1]];
export const ordenar = (c, ordem = "energia") => Object.keys(c).filter(s => c[s] > 0).sort(ordem === "nivel" ? porNivel : (a, b) => SUBNIVEIS.indexOf(a) - SUBNIVEIS.indexOf(b));
export const texto = (c, ordem) => ordenar(c, ordem).map(s => s + sob(c[s])).join(" ");
export const html = (c, ordem) => ordenar(c, ordem).map(s => `<span class="sub t-${s[1]}">${s}<sup>${c[s]}</sup></span>`).join(" ");
/* gás nobre anterior cuja configuração cabe inteira em c */
export function abreviar(c){ for (const z of [86, 54, 36, 18, 10, 2]) { const g = fundamental(z); if (total(c) > z && Object.keys(g).every(s => c[s] === g[s])) { const r = { ...c }; Object.keys(g).forEach(s => delete r[s]); return { gas: elemento(z).simbolo, resto: r }; } } return { gas: null, resto: c }; }
export const textoCurto = (c, ordem) => { const a = abreviar(c); return (a.gas ? `[${a.gas}] ` : "") + texto(a.resto, ordem); };
export const htmlCurto = (c, ordem) => { const a = abreviar(c); return (a.gas ? `<span class="gas">[${a.gas}]</span> ` : "") + html(a.resto, ordem); };
export function camadas(c){ const k = []; for (const s in c) k[s[0] - 1] = (k[s[0] - 1] || 0) + c[s]; for (let i = 0; i < k.length; i++) k[i] = k[i] || 0; return k; }
/* cátion: saem primeiro os elétrons do maior n (e, nele, do maior ℓ). ânion: entram pela ordem do diagrama. */
export function ion(z, carga){
  const c = fundamental(z);
  for (let q = carga; q > 0; q--) { const s = Object.keys(c).filter(x => c[x] > 0).sort(porNivel).pop(); if (!--c[s]) delete c[s]; }
  for (let q = -carga; q > 0; q--) { const s = SUBNIVEIS.find(x => (c[x] || 0) < capDe(x)); c[s] = (c[s] || 0) + 1; }
  return c;
}
export const cargaTexto = q => q === 0 ? "" : (Math.abs(q) > 1 ? sob(Math.abs(q)) : "") + (q > 0 ? "⁺" : "⁻");

/* bloco pelo diagrama; o hélio fica no bloco s */
export const bloco = z => ultimo(z)[0][1];
export const representativo = z => { const g = elemento(z).grupo; return g === 1 || g === 2 || g >= 13; };
export const valencia = z => representativo(z) ? camadas(fundamental(z)).at(-1) : null;
export const lugar = z => { const e = elemento(z); return `${e.periodo}º período, ${e.grupo ? `grupo ${e.grupo}` : e.z < 80 ? "série dos lantanídeos" : "série dos actinídeos"}`; };

/* caixas dos orbitais pela regra de Hund: primeiro um elétron em cada orbital, com o mesmo spin */
export function hund(t, k){ const n = 2 * ELE[t] + 1; return Array.from({ length: n }, (_, i) => (i < k ? 1 : 0) + (i < k - n ? 1 : 0)); }
/* convenção da plataforma: orbitais de −ℓ a +ℓ; o primeiro elétron de cada orbital tem ms = +½ */
export function quanticos(sub, k){ const l = ELE[sub[1]], n = 2 * l + 1, i = (k - 1) % n; return { n: +sub[0], l, m: i - l, ms: k <= n ? 0.5 : -0.5 }; }
export const quanticosValidos = q => q.n >= 1 && q.l >= 0 && q.l < q.n && Math.abs(q.m) <= q.l && Math.abs(q.ms) === 0.5;
export const comSinal = m => m > 0 ? `+${m}` : m < 0 ? `−${-m}` : "0";
export const spin = ms => ms > 0 ? "+½" : "−½";

/* confere caixas desenhadas pelo estudante. Cada caixa é "" , "u" (↑), "d" (↓), "ud" ou uma dupla errada ("uu", "dd") */
export function conferirCaixas(cx, k){
  const n = cx.reduce((a, x) => a + x.length, 0);
  if (cx.some(x => x === "uu" || x === "dd")) return { ok: false, tipo: "pauli", msg: "Há um orbital com dois elétrons de mesmo spin. Pelo princípio da exclusão de Pauli, os dois elétrons de um orbital têm spins opostos." };
  if (n !== k) return { ok: false, tipo: "conta", msg: `Você colocou ${n} ${n === 1 ? "elétron" : "elétrons"}, e o sorteio deu ${k}.` };
  if (cx.some(x => x.length === 2) && cx.some(x => !x)) return { ok: false, tipo: "hund", msg: "Há um orbital com par e outro vazio. Pela regra de Hund, cada orbital recebe um elétron antes de se formar o primeiro par." };
  const sos = new Set(cx.filter(x => x.length === 1)); if (sos.size > 1) return { ok: false, tipo: "hund", msg: "Os elétrons sozinhos estão com spins diferentes. Pela regra de Hund, eles ficam com o mesmo spin." };
  return { ok: true };
}
/* confere uma distribuição de e elétrons. Aceita a ordem do diagrama e, se z for dado, também a medida. */
export function conferir(c, e, z = null){
  const erros = [], t = total(c), dia = peloDiagrama(e), igual = (a, b) => SUBNIVEIS.every(s => (a[s] || 0) === (b[s] || 0));
  for (const s in c) if (c[s] > capDe(s)) erros.push(`${s} tem ${c[s]} elétrons, mas o subnível ${s[1]} comporta no máximo ${capDe(s)}.`);
  if (!erros.length && t === e && igual(c, dia)) return { ok: true, tipo: "diagrama", erros };
  if (!erros.length && z && t === e && igual(c, fundamental(z))) return { ok: true, tipo: "medida", erros };
  const us = SUBNIVEIS.filter(s => c[s] > 0), max = us.length ? SUBNIVEIS.indexOf(us.at(-1)) : -1, furo = SUBNIVEIS.slice(0, max).find(s => (c[s] || 0) < capDe(s));
  if (furo && !erros.length) erros.push(`${furo} ainda não está cheio (${c[furo] || 0} de ${capDe(furo)}), e você já usou ${us.at(-1)}. No diagrama, ${furo} vem antes.`);
  if (t < e) erros.push(`${e - t === 1 ? "Falta 1 elétron" : `Faltam ${e - t} elétrons`} para chegar a ${e}.`);
  if (t > e) erros.push(`${t - e === 1 ? "Sobra 1 elétron" : `Sobram ${t - e} elétrons`}: o total deveria ser ${e}.`);
  return { ok: false, erros };
}
