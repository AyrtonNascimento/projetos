/* RadioLab 3D · Memória radioativa (modo de jogo da V10.0). Sem DOM e determinístico (semente).
   Cada par liga duas faces que significam a mesma coisa: a notação e o nome do nuclídeo, a emissão e o que sai do núcleo,
   o conceito e a definição, ou o decaimento e o produto. Os produtos vêm da base (modos documentados pelo IAEA), nunca de conta. */
import { sorteio, nota } from "./partida.js";

export const EMISSAO_PARES = [
  ["α", "Sai um núcleo de hélio-4 (A − 4, Z − 2)"], ["β⁻", "Um nêutron vira próton e sai um elétron (Z + 1)"], ["β⁺", "Um próton vira nêutron e sai um pósitron (Z − 1)"],
  ["Captura eletrônica", "O núcleo captura um elétron do próprio átomo (Z − 1)"], ["γ", "Sai só energia: A e Z não mudam"]
];
export const CONCEITO_PARES = [
  ["Meia-vida", "Tempo para metade dos núcleos de uma amostra decair"], ["Isótopos", "Mesmo número de prótons, número de massa diferente"],
  ["Isóbaros", "Mesmo número de massa, número de prótons diferente"], ["Isótonos", "Mesmo número de nêutrons"],
  ["Série radioativa", "Cadeia de decaimentos que termina num núcleo estável"], ["Número atômico (Z)", "Quantidade de prótons do núcleo"],
  ["Número de massa (A)", "Soma de prótons e nêutrons"], ["Atividade", "Número de decaimentos por segundo (becquerel)"]
];
/* por nível: quantos pares e de que tipos */
export const NIVEL_MEM = {
  iniciante: { pares: 6, tipos: ["emissao", "conceito"] }, basico: { pares: 6, tipos: ["emissao", "nome"] },
  intermediario: { pares: 8, tipos: ["nome", "emissao", "conceito"] }, avancado: { pares: 8, tipos: ["produto", "nome"] },
  especialista: { pares: 10, tipos: ["produto", "nome", "conceito"] }, pesquisador: { pares: 10, tipos: ["produto", "nome", "conceito", "emissao"] }
};
const ROT_MODO = { alfa: "α", betaMenos: "β⁻", betaMais: "β⁺", captura: "captura eletrônica" };
const embaralha = (r, l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* todos os pares possíveis de um tipo */
export function candidatos(D, tipo){
  const B = D.nuclideos.filter(n => n.series && n.series.length);
  if (tipo === "emissao") return EMISSAO_PARES.map(([a, b]) => ({ tipo, a, b }));
  if (tipo === "conceito") return CONCEITO_PARES.map(([a, b]) => ({ tipo, a, b }));
  if (tipo === "nome") return B.map(n => ({ tipo, a: nota(n), b: n.nome }));
  if (tipo === "produto") return B.flatMap(n => (n.modos || []).filter(m => ROT_MODO[m.tipo] && m.produto && D.porId.get(m.produto) && m.pct >= 50)
    .map(m => ({ tipo, a: m.tipo === "captura" ? `${n.nome} sofre captura eletrônica` : `${n.nome} emite ${ROT_MODO[m.tipo]}`, b: D.porId.get(m.produto).nome })));
  return [];
}

/* o tabuleiro: pares sem repetir nenhuma face; cartas embaralhadas. { pares:[{a,b,tipo}], cartas:[{p, lado, t}] } */
export function gerarMemoria(D, nivel = "intermediario", seed = 1){
  const r = sorteio(seed), cfg = NIVEL_MEM[nivel] || NIVEL_MEM.intermediario, faces = new Set(), pares = [];
  const porTipo = Object.fromEntries(cfg.tipos.map(t => [t, embaralha(r, candidatos(D, t))]));
  for (let volta = 0; pares.length < cfg.pares && volta < 50; volta++) for (const t of cfg.tipos) {
    if (pares.length >= cfg.pares) break;
    const c = porTipo[t].find(x => !faces.has(x.a) && !faces.has(x.b)); if (!c) continue;
    porTipo[t] = porTipo[t].filter(x => x !== c); faces.add(c.a); faces.add(c.b); pares.push(c);
  }
  const cartas = embaralha(r, pares.flatMap((p, i) => [{ p: i, lado: "a", t: p.a }, { p: i, lado: "b", t: p.b }]));
  return { nivel, pares, cartas };
}

/* duas cartas formam par? (mesmo par, lados diferentes) */
export const formaPar = (c1, c2) => !!c1 && !!c2 && c1 !== c2 && c1.p === c2.p && c1.lado !== c2.lado;
/* pontos: 10 por par, menos 2 por tentativa errada, nunca abaixo de zero e nunca tirando o que já ganhou de XP */
export const pontosMemoria = (pares, erros) => Math.max(0, pares * 10 - erros * 2);
