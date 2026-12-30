/* Roletas Pauling Digital · regras dos minijogos. Sem DOM: os testes rodam no Node.
   Quebra-cabeça dos orbitais, Corrida dos elétrons e Elemento misterioso. */
import * as A from "./atomo.js";
import { IONS, qUltimo, qLugar, qElemento, qValencia, qCaixas } from "./banco.js";
const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), um = l => l[int(0, l.length - 1)];
const mistura = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = int(0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const nm = z => A.elemento(z).nome.toLowerCase(), MAIS = { 1: "u", 2: "ud", 0: "" };

/* ---------- 1. quebra-cabeça dos orbitais ---------- */
export const NIVEIS_Q = { facil: ["Começar", "Átomos do boro ao argônio, com o número de elétrons de cada subnível à vista."], medio: ["Avançar", "Átomos do escândio ao xenônio. Você descobre quantos elétrons há em cada subnível."], dificil: ["Desafiar", "Íons e átomos que são exceção ao diagrama."] };
const certaDe = (t, k) => A.hund(t, k).map(x => MAIS[x]), chave = cx => cx.join("|");
/* peças que parecem certas e quebram uma regra: spins iguais no par, par antes da hora, spins trocados, conta errada */
function erradas(t, k){
  const n = 2 * A.ELE[t] + 1, c = certaDe(t, k), l = [], cp = f => { const x = [...c]; if (f(x) !== false) l.push(x); };
  cp(x => { const i = x.lastIndexOf("ud"); if (i < 0) return false; x[i] = "uu"; });
  if (n > 1) { cp(x => { const u = x.lastIndexOf("u"), a = x.indexOf("u"); if (a < 0 || u <= a) return false; x[a] = "ud"; x[u] = ""; }); cp(x => { const us = x.flatMap((v, i) => v === "u" ? [i] : []); if (us.length < 2) return false; x[us[1]] = "d"; }); }
  if (k > 1) l.push(certaDe(t, k - 1)); if (k < A.CAP[t]) l.push(certaDe(t, k + 1));
  return l.filter(x => !A.conferirCaixas(x, k).ok);
}
export function novoQuebra(nivel, ion = null){
  let z, q = 0;
  if (ion) [z, q] = ion; else if (nivel === "facil") z = int(5, 18); else if (nivel === "medio") do z = int(21, 54); while (A.temExcecao(z)); else if (Math.random() < 0.6) { const [s, c] = um(IONS); z = A.POR_SIMBOLO[s].z; q = c; } else z = um([24, 29, 42, 46, 47, 79]);
  const c = q ? A.ion(z, q) : A.fundamental(z), a = nivel === "facil" ? { gas: null, resto: c } : A.abreviar(c), vagas = A.ordenar(a.resto).map(s => ({ s, k: a.resto[s] }));
  const pecas = vagas.map(v => certaDe(v.s[1], v.k)), usadas = new Set(pecas.map(chave)), falsas = [];
  for (const v of [...vagas].reverse()) for (const x of mistura(erradas(v.s[1], v.k))) if (falsas.length < 4 && !usadas.has(chave(x))) { usadas.add(chave(x)); falsas.push(x); }
  return { z, q, e: z - q, nivel, gas: a.gas, vagas, pecas: mistura([...pecas, ...falsas]).map((cx, i) => ({ i, cx, t: A.TIPOS[(cx.length - 1) / 2] })), excecao: q === 0 && A.temExcecao(z), c, rotulo: `${nm(z)}${q ? `, ${A.elemento(z).simbolo}${A.cargaTexto(q)}` : ""}` };
}
/* confere a peça cx na vaga {s, k} */
export function encaixe(cx, v, j){
  if (!cx) return { ok: false, tipo: "vazia", msg: "Falta uma peça aqui." };
  const n = 2 * A.ELE[v.s[1]] + 1; if (cx.length !== n) return { ok: false, tipo: "tamanho", msg: `O subnível ${v.s[1]} tem ${n} ${n === 1 ? "orbital" : "orbitais"}, e esta peça tem ${cx.length}.` };
  const r = A.conferirCaixas(cx, v.k); return r.tipo === "conta" ? { ...r, msg: `A quantidade de elétrons não é a deste subnível. ${j.q || j.excecao ? "Confira a configuração do último passo da dica." : `Distribua ${j.e} elétrons seguindo as setas do diagrama.`}` } : r;
}
export const dicasQuebra = j => [`Conte as caixas de cada peça: s tem 1 orbital, p tem 3, d tem 5 e f tem 7.`, "Dentro de um orbital, os dois elétrons têm spins opostos (Pauli). Cada orbital recebe um elétron antes de se formar o primeiro par, e os sozinhos têm o mesmo spin (Hund).", `${j.q > 0 ? `O átomo perdeu ${j.q} ${j.q === 1 ? "elétron" : "elétrons"}, primeiro os do maior nível. ` : j.q < 0 ? `O átomo ganhou ${-j.q} ${j.q === -1 ? "elétron" : "elétrons"}. ` : j.excecao ? "Este elemento é uma exceção ao diagrama. " : ""}A configuração é ${A.htmlCurto(j.c)}.`];

/* ---------- 2. corrida dos elétrons ---------- */
export const PISTAS = { 18: "Até o argônio (18 casas)", 36: "Até o criptônio (36 casas)" };
/* pergunta sobre o elemento da casa de chegada */
export function perguntaCasa(z){
  const [s, k] = A.ultimo(z), l = [() => qUltimo(z), () => qLugar(z), () => qElemento(z)]; if (z > 2 && A.representativo(z)) l.push(() => qValencia(z)); if (s[1] !== "s" && !A.temExcecao(z)) l.push(() => qCaixas(s, k)); return um(l)();
}
export const novaCorrida = (n, fim, junto) => ({ fim, junto, n, pos: Array(junto ? 1 : n).fill(0), vez: 0 });
export const peao = j => j.junto ? 0 : j.vez % j.n;
export const destino = (j, passos) => Math.min(j.fim, j.pos[peao(j)] + passos);
/* fecha a vez. Separados, a corrida só termina no fim da volta: todos jogam o mesmo número de vezes. */
export function fecharVez(j, z){ if (z) j.pos[peao(j)] = z; j.vez++; const chegou = j.pos.some(p => p >= j.fim); return chegou && (j.junto || j.vez % j.n === 0); }
export const vencedores = j => { const m = Math.max(...j.pos); return j.pos.flatMap((p, i) => p === m ? [i] : []); };

/* ---------- 3. elemento misterioso ---------- */
export const FAIXAS = { 20: "Do hidrogênio ao cálcio", 54: "Do hidrogênio ao xenônio", 118: "Todos os 118 elementos" };
const desemp = z => Object.entries(A.fundamental(z)).reduce((a, [s, k]) => a + A.hund(s[1], k).filter(x => x === 1).length, 0), ncam = z => A.camadas(A.fundamental(z)).length;
/* cada pista: [nome, valor para comparar, frase]. Vão da mais geral à que decide. */
export const PISTAS_M = [
  ["bloco", A.bloco, v => `Está no <b class="t-${v}">bloco ${v}</b>.`],
  ["número de camadas ocupadas", ncam, v => `Tem elétrons em ${v} ${v === 1 ? "camada" : "camadas"}.`],
  ["classe", z => A.elemento(z).categoria, v => `Classe: ${A.CATEGORIAS[v].toLowerCase()}.`],
  ["número de elétrons desemparelhados", desemp, v => v ? `O átomo neutro tem ${v} ${v === 1 ? "elétron desemparelhado" : "elétrons desemparelhados"}.` : "O átomo neutro tem todos os elétrons em pares."],
  ["último subnível do diagrama", z => A.ultimo(z).join(":"), v => { const [s, k] = v.split(":"); return `Pelo diagrama, a configuração termina em <b class="t-${s[1]}">${s}${A.sob(k)}</b>.`; }]
];
export const pistaDe = (z, i) => PISTAS_M[i][2](PISTAS_M[i][1](z));
export const servem = (z, abertas, max) => A.TABELA.filter(e => e.z <= max && PISTAS_M.slice(0, abertas).every(p => p[1](e.z) === p[1](z))).map(e => e.z);
/* compara o palpite com o misterioso só pelas pistas já abertas, para não entregar as outras */
export function comparar(z, palpite, abertas){
  const L = PISTAS_M.slice(0, abertas), dif = L.find(p => p[1](z) !== p[1](palpite)), f = p => p[2](p[1](palpite)).replace(/\.$/, "").replace(/^./, c => c.toLowerCase());
  return dif ? `Não é o elemento ${nm(palpite)}. Reveja a pista “${dif[0]}”: para ele, seria “${f(dif)}”.` : `O elemento ${nm(palpite)} combina com as pistas abertas, mas não é ele. Abra outra pista.`;
}
export const sortearElemento = (max, fora = []) => um(A.TABELA.filter(e => e.z <= max && !fora.includes(e.z)).map(e => e.z));
