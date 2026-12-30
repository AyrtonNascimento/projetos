/* DOMINOX Digital · XP, missões e medalhas. Tudo sai do progresso guardado na conta. Sem DOM.
   O resultado da partida (quem bateu) não soma XP: é contado à parte. */
export const PONTOS = { nox: 20, encaixe: 20, excecao: 30, conta: 15, conceito: 15, lab: 20, dia: 10, missao: 100 };
export const ATIVIDADES = { nox: "Acertar o NOX de uma peça", encaixe: "Encaixar uma peça", excecao: "Acertar o NOX de uma exceção", conta: "Montar uma conta na calculadora", conceito: "Acertar uma questão das unidades", lab: "Cumprir um desafio do laboratório", dia: "Descobrir uma situação do dia a dia", missao: "Concluir uma missão" };
export const NOVO = () => ({ pts: {}, unid: {}, esp: [], top: {}, jogos: { fim: 0, bateu: 0, pc: 0, grupos: 0 }, completa: 0, melhor: 0, formulas: [], quiz: [] });
const n = (P, k) => +P.pts[k] || 0, EXC = ["OF2", "O2F2", "NaH", "H2O2", "ZnO2"];
export const MISSOES = [
  ["primeira", "Primeira linha", "Termine uma partida", P => [P.jogos.fim, 1]], ["elos", "Trinta elos", "Encaixe 30 peças", P => [n(P, "encaixe"), 30]], ["colecao", "Coleção completa", "Acerte o NOX das 28 espécies do dominó", P => [P.esp.length, 28]],
  ["excecoes", "Fora da regra", "Acerte as 5 exceções do dominó", P => [EXC.filter(k => P.esp.includes(k)).length, 5]], ["vinte", "Quase todas", "Ligue 20 peças numa mesma linha completa", P => [P.melhor, 20]], ["completa", "As 28 em linha", "Use todas as peças em uma linha só", P => [P.completa, 1]],
  ["contas", "Conta feita", "Monte 8 contas diferentes na calculadora", P => [P.formulas.length, 8]], ["maquina", "Contra a máquina", "Termine 3 partidas com o computador", P => [P.jogos.pc, 3]]
].map(([id, t, d, f]) => ({ id, t, d, f }));
export const missoes = P => MISSOES.map(m => { const [v, a] = m.f(P); return { ...m, v: Math.min(v, a), a, ok: v >= a }; });
export function xp(P){ let t = 0; for (const k in PONTOS) if (k !== "missao") t += n(P, k) * PONTOS[k]; return t + missoes(P).filter(m => m.ok).length * PONTOS.missao; }
const NIVEIS = [["Iniciante", 0], ["Explorador", 200], ["Investigador", 700], ["Especialista", 1600], ["Cientista", 3200]];
export function nivel(t){ let i = 0; while (i < 4 && t >= NIVEIS[i + 1][1]) i++; const p = NIVEIS[i + 1]; return { n: i + 1, nome: NIVEIS[i][0], falta: p ? p[1] - t : 0, frac: p ? (t - NIVEIS[i][1]) / (p[1] - NIVEIS[i][1]) : 1, prox: p ? p[0] : null }; }
export const medalhas = P => [["Aprendiz do NOX", "Acertar o NOX de 5 espécies", P.esp.length, 5], ["Explorador Químico", "Acertar o NOX de 15 espécies", P.esp.length, 15], ["Mestre das Conexões", "Encaixar 60 peças", n(P, "encaixe"), 60], ["Especialista em Peróxidos", "Acertar o H₂O₂ e o ZnO₂", ["H2O2", "ZnO2"].filter(k => P.esp.includes(k)).length, 2], ["Caçador de Exceções", "Acertar exceções 15 vezes", n(P, "excecao"), 15], ["Mestre da Equação", "Montar 20 contas", n(P, "conta"), 20], ["Guardião dos Elétrons", "Acertar o NOX 100 vezes", n(P, "nox") + n(P, "excecao"), 100], ["Dominador do DOMINOX", "Fazer 3 linhas completas", P.completa, 3], ["Cientista do NOX", "Concluir todas as missões", missoes(P).filter(m => m.ok).length, MISSOES.length]].map(([t, d, v, a]) => ({ t, d, v: Math.min(v, a), a, ok: v >= a }));
