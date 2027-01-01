/* RadioLab 3D · pontos (XP), níveis, estrelas, medalhas e passaporte (V8.0, seção 28). Adaptado do OrganiLab (organica/js/xp.js).
   Nada disso é guardado: tudo se calcula do progresso (P), que só registra o que foi feito, sem repetição.
   Por isso o XP não se perde, não se conta duas vezes e não diminui quando a pessoa erra. Sem DOM. */
import { MUNDOS, UNIDADES } from "./jornada/indice.js";

/* a tabela da seção 28 do prompt */
export const PONTOS = { passo: 5, hip: 5, certa: 10, ativ: 10, refl: 15, eq: 20, des: 20, ser: 100, inv: 60, tema: 40, vista: 2, cie: 5 };
export const ROTULO = { passo: "etapa da Jornada", hip: "hipótese registrada", certa: "questão correta", ativ: "atividade concluída", refl: "reflexão",
  eq: "equação nuclear correta", des: "desafio concluído", ser: "série radioativa completa", inv: "investigação científica", tema: "tema do cotidiano",
  vista: "radionuclídeo explorado", cie: "cientista explorado" };

/* os dez níveis da seção 28 */
export const NIVEIS = [["Explorador Atômico", 0], ["Aprendiz Nuclear", 100], ["Investigador de Isótopos", 250], ["Especialista Alfa", 500], ["Especialista Beta", 850],
  ["Explorador Gama", 1300], ["Construtor Nuclear", 1900], ["Mestre das Séries", 2700], ["Cientista Nuclear", 3700], ["Pesquisador RadioLab", 5000]];

/* as conquistas que o progresso guarda: cada uma é uma lista de identificadores, sem repetição */
export const CONQ = {
  hip: { max: 80, re: /^(exp|inv):[a-z0-9-]{1,30}$/ },           // hipótese escrita num experimento ou numa investigação
  refl: { max: 40, re: /^inv:[a-z0-9-]{1,30}$/ },                 // reflexão escrita numa investigação
  exp: { max: 40, re: /^[a-z0-9-]{1,30}$/ },                      // experimento concluído (simulação + conclusão)
  inv: { max: 20, re: /^[a-z0-9-]{1,30}$/ },                      // investigação concluída
  tema: { max: 30, re: /^[a-z0-9-]{1,30}$/ },                     // módulo do Mundo Real concluído
  eq: { max: 300, re: /^[a-z0-9-]{3,12}:[a-zA-Z]{2,10}$/ },        // equação prevista certa no Construtor: o núcleo-pai e a emissão
  ser: { max: 4, re: /^(u238|u235|th232|np237)$/ },                // série montada do início ao fim, sem o "completar pela base"
  des: { max: 80, re: /^[a-z]{3,20}:[a-z]{3,20}$/ },               // desafio concluído: modo do jogo e nível (ou cientistas:jogo)
  cie: { max: 40, re: /^[a-z0-9-]{1,30}$/ },                      // cientista explorado
  bq: { max: 900, re: /^[a-z0-9-]{3,40}$/ }                       // questão do banco acertada (uma vez cada)
};
export function limparConq(c){
  const r = {}; for (const [k, def] of Object.entries(CONQ)) { const v = c && Array.isArray(c[k]) ? c[k] : []; r[k] = [...new Set(v.filter(x => typeof x === "string" && def.re.test(x)))].slice(0, def.max); }
  return r;
}

const vals = o => Object.values(o || {}).filter(x => x && typeof x === "object");
const escrito = r => !!(r && typeof r.t === "string" && r.t.trim().length >= 20);
/* o mesmo resumo de js/unidade.js (aqui sem DOM, para o Node) */
export function resumo(r){
  r = r || {}; const p = (r.p || []).length, q = Object.values(r.q || {}), certas = q.filter(Boolean).length;
  return { passos: p, respondidas: q.length, certas, total: r.n || 0, feita: p >= 8 && r.n > 0 && q.length >= r.n };
}
const n = (P, k) => ((P.cq || {})[k] || []).length;

export function xpUnidade(r){
  if (!r) return {};
  return { passo: Math.min(8, (r.p || []).length) * PONTOS.passo, hip: r.h !== undefined ? PONTOS.hip : 0, certa: Math.min(12, resumo(r).certas) * PONTOS.certa,
    ativ: Math.min(8, (r.at || []).length) * PONTOS.ativ, refl: escrito(r) ? PONTOS.refl : 0 };
}
const soma = o => Object.values(o).reduce((a, b) => a + b, 0);
export function xp(P){
  const s = { passo: 0, hip: 0, certa: 0, ativ: 0, refl: 0 };
  vals(P.unidades).forEach(r => Object.entries(xpUnidade(r)).forEach(([k, v]) => { s[k] += v; }));
  s.hip += n(P, "hip") * PONTOS.hip; s.refl += n(P, "refl") * PONTOS.refl; s.ativ += n(P, "exp") * PONTOS.ativ; s.certa += n(P, "bq") * PONTOS.certa;
  s.eq = n(P, "eq") * PONTOS.eq; s.des = n(P, "des") * PONTOS.des; s.ser = n(P, "ser") * PONTOS.ser; s.inv = n(P, "inv") * PONTOS.inv; s.tema = n(P, "tema") * PONTOS.tema;
  s.vista = (P.vistas || []).length * PONTOS.vista; s.cie = n(P, "cie") * PONTOS.cie;
  return { total: soma(s), partes: s };
}
export function nivel(total){
  let i = 0; while (i + 1 < NIVEIS.length && total >= NIVEIS[i + 1][1]) i++;
  const prox = NIVEIS[i + 1];
  return { n: i + 1, nome: NIVEIS[i][0], prox: prox ? prox[0] : null, falta: prox ? prox[1] - total : 0, frac: prox ? (total - NIVEIS[i][1]) / (prox[1] - NIVEIS[i][1]) : 1 };
}
/* três estrelas por unidade: percorrer os oito passos; acertar 70 % das questões; acertar todas e escrever a reflexão */
export function estrelas(r){
  if (!r) return [false, false, false]; const s = resumo(r);
  return [s.passos >= 8, s.total > 0 && s.certas / s.total >= 0.7, s.total > 0 && s.certas >= s.total && escrito(r)];
}
/* o mapa: cada mundo da Jornada, com unidades feitas e estrelas */
export const mapa = P => MUNDOS.map(m => { const us = UNIDADES.filter(u => u.m === m.n), rs = us.map(u => (P.unidades || {})[u.id]);
  return { ...m, total: us.length, feitas: rs.filter(r => resumo(r).feita).length, estrelas: rs.reduce((t, r) => t + estrelas(r).filter(Boolean).length, 0) }; });

/* medalhas e conquistas: cada uma diz quanto falta (v de n) */
export function medalhas(P){
  const us = vals(P.unidades), feitas = us.filter(r => resumo(r).feita).length, est3 = us.filter(r => estrelas(r).every(Boolean)).length;
  const hip = us.filter(r => r.h !== undefined).length + n(P, "hip"), modos = new Set(((P.cq || {}).des || []).map(d => d.split(":")[0])).size;
  const M = (id, ic, t, d, v, total) => ({ id, ic, t, d, v: Math.min(v, total), n: total, ok: v >= total });
  return [
    M("primeira", "⚛️", "Primeiro núcleo", "Concluir uma unidade da Jornada", feitas, 1),
    M("mundo", "🗺️", "Viajante nuclear", "Concluir 12 unidades da Jornada", feitas, 12),
    M("constelacao", "⭐", "Constelação", "Ganhar as 3 estrelas em 5 unidades", est3, 5),
    M("curiosa", "💡", "Mente curiosa", "Registrar 10 hipóteses", hip, 10),
    M("equacoes", "🧮", "Balanço perfeito", "Acertar 10 equações no Construtor", n(P, "eq"), 10),
    M("series", "⛓️", "Mestre das séries", "Montar as 4 séries no Construtor", n(P, "ser"), 4),
    M("laboratorio", "🧪", "Bancada virtual", "Concluir 5 experimentos", n(P, "exp"), 5),
    M("investiga", "🔎", "Investigação completa", "Concluir as 8 investigações", n(P, "inv"), 8),
    M("cotidiano", "🏥", "Olhar no mundo", "Concluir 5 temas do Mundo Real", n(P, "tema"), 5),
    M("colecao", "🧩", "Coleção de núcleos", "Explorar 30 radionuclídeos", (P.vistas || []).length, 30),
    M("historia", "📜", "Na trilha dos cientistas", "Explorar 10 cientistas", n(P, "cie"), 10),
    M("desafios", "🏅", "Desafiante", "Concluir desafios em 5 modos do jogo", modos, 5),
    M("banco", "📝", "Cem acertos", "Acertar 100 questões diferentes do banco", n(P, "bq"), 100)
  ];
}

/* passaporte científico: um carimbo por mundo (todas as unidades) e um por área do RadioLab */
export function passaporte(P){
  const M = mapa(P).map(m => ({ id: "m" + m.n, ic: m.ic, t: `Mundo ${m.n}: ${m.t}`, ok: m.feitas >= m.total, v: m.feitas, n: m.total, r: `jornada/${m.n}` }));
  const A = (id, ic, t, v, total, r) => ({ id, ic, t, ok: v >= total, v: Math.min(v, total), n: total, r });
  return [...M,
    A("lab", "🧪", "Laboratório Virtual", n(P, "exp"), 1, "laboratorio"), A("inv", "🔎", "Investigação científica", n(P, "inv"), 1, "investigar"),
    A("mr", "🏥", "Mundo Real", n(P, "tema"), 1, "mundoreal"), A("cons", "🧱", "Construtor Nuclear", n(P, "eq"), 1, "construtor"),
    A("jogo", "🃏", "Séries Radioativas (jogo)", n(P, "des"), 1, "jogar"), A("banco", "📝", "Banco de questões", n(P, "bq"), 10, "questoes")];
}

/* o resumo de atividades do certificado de participação */
export function atividades(P){
  const us = vals(P.unidades);
  /* [plural, quantidade, singular] */
  return [["Unidades da Jornada concluídas", us.filter(r => resumo(r).feita).length, "Unidade da Jornada concluída"], ["Experimentos concluídos", n(P, "exp"), "Experimento concluído"],
    ["Investigações concluídas", n(P, "inv"), "Investigação concluída"], ["Temas do Mundo Real", n(P, "tema"), "Tema do Mundo Real"], ["Equações nucleares certas", n(P, "eq"), "Equação nuclear certa"],
    ["Séries montadas", n(P, "ser"), "Série montada"], ["Desafios do jogo", n(P, "des"), "Desafio do jogo"], ["Questões do banco acertadas", n(P, "bq"), "Questão do banco acertada"],
    ["Radionuclídeos explorados", (P.vistas || []).length, "Radionuclídeo explorado"], ["Cientistas explorados", n(P, "cie"), "Cientista explorado"]];
}
