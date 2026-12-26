/* =========================================================
   Dominó Inorgânico · missões diárias e semanais (versão 4.0)
   A missão é sorteada pela data (todo aparelho vê as mesmas no mesmo dia) e conta o que o
   estudante fizer a partir daquele dia ou semana. Não há cronômetro: só o dia e a semana.
   Concluir uma missão dá XP.missao (100, como na spec; o professor pode mudar na turma).
   ========================================================= */
export const TIPOS = {
  encaixes:       { v: P => P.certos,                 t: n => `Faça ${n} encaixes certos no Clássico ou no Treino`, metas: [10, 40], link: "#/jogar" },
  partidas:       { v: P => P.partidas,               t: n => `Jogue ${n} partida${n > 1 ? "s" : ""} até o fim`, metas: [1, 3], link: "#/jogar" },
  rodadas:        { v: P => P.rodadasVencidas,        t: n => `Vença ${n} rodada${n > 1 ? "s" : ""}`, metas: [1, 4], link: "#/jogar" },
  quiz:           { v: P => P.quiz.sessoes,           t: n => `Conclua ${n} quiz`, metas: [1, 3], link: "#/quiz" },
  desafios:       { v: P => P.desafios.feitos,        t: n => `Resolva ${n} desafios químicos`, metas: [2, 6], link: "#/desafios" },
  justificativas: { v: P => P.justificativas,         t: n => `Acerte ${n} justificativas científicas`, metas: [2, 5], link: "#/desafios/justificar" },
  classificar:    { v: P => P.classificador.certos,   t: n => `Classifique ${n} compostos no treino de classificação`, metas: [5, 15], link: "#/inicio" },
  modulos:        { v: P => Object.values(P.modulos || {}).filter(Boolean).length, t: n => `Faça os exercícios de ${n} módulo${n > 1 ? "s" : ""} do Aprender`, metas: [1, 3], link: "#/aprender" }
};
const NOMES = Object.keys(TIPOS);
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function chaves(d = new Date()) {
  const seg = new Date(d); seg.setDate(d.getDate() - ((d.getDay() + 6) % 7));   // semana começa na segunda
  return { dia: ymd(d), semana: "s" + ymd(seg) };
}
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
/* duas missões por período, diferentes entre si; as da semana não repetem as do dia */
export function sorteio(chave, evitar = []) {
  const l = NOMES.filter(n => !evitar.includes(n)), h = hash(chave);
  const a = l[h % l.length], b = l.filter(n => n !== a)[(h >>> 8) % (l.length - 1)];
  return [a, b];
}
function periodo(P, qual, chave, evitar) {
  const m = P.missoes = P.missoes || { total: 0 };
  if (!m[qual] || m[qual].chave !== chave) {
    const tipos = sorteio(chave, evitar);
    m[qual] = { chave, tipos, base: Object.fromEntries(tipos.map(t => [t, TIPOS[t].v(P) || 0])), feitas: [] };
  }
  return m[qual];
}
/* estado das 4 missões de hoje e desta semana */
export function estado(P, d = new Date()) {
  const k = chaves(d), dia = periodo(P, "dia", k.dia, []), sem = periodo(P, "semana", k.semana, dia.tipos);
  return [["dia", dia, 0], ["semana", sem, 1]].flatMap(([qual, per, i]) => per.tipos.map(t => {
    const meta = TIPOS[t].metas[i], feito = per.feitas.includes(t), prog = Math.max(0, (TIPOS[t].v(P) || 0) - per.base[t]);
    return { qual, tipo: t, texto: TIPOS[t].t(meta), meta, prog: feito ? meta : Math.min(prog, meta), feito, pronto: !feito && prog >= meta, link: TIPOS[t].link };
  }));
}
/* marca as missões cumpridas e devolve as que acabaram de ser concluídas */
export function verificar(P, ganhar, xp) {
  const novas = estado(P).filter(m => m.pronto);
  for (const m of novas) { P.missoes[m.qual].feitas.push(m.tipo); P.missoes.total = (P.missoes.total || 0) + 1; ganhar(xp); }
  return novas;
}
