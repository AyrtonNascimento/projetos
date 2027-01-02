/* Ludo das Ligações Químicas · pontos (sem tela). Dois placares que não se misturam:
   o desempenho pedagógico (XP, só por aprender) e o desempenho estratégico (partidas, capturas, peças concluídas).
   Vencer, ter sorte no dado ou responder rápido não dá XP. Errar ou usar recursos de acessibilidade não tira nada. */
export const PONTOS = { cat1: 10, cat2: 20, cat3: 30, recuperacao: 10, revisar: 2, modulo: 15, exap: 5, lab: 10, qbas: 10, qint: 20, qava: 30, desafio: 60, coop: 30 };
export const ATIVIDADES = { cat1: "Acertar uma carta de Categoria I (básica)", cat2: "Acertar uma carta de Categoria II (intermediária)", cat3: "Acertar uma carta de Categoria III (avançada)", recuperacao: "Concluir uma atividade de recuperação", revisar: "Ler a explicação de uma carta", modulo: "Concluir um módulo do Aprender (uma vez por módulo)", exap: "Acertar de primeira um exercício do Aprender (uma vez por exercício)", lab: "Concluir uma parte do LabLigações (uma vez por parte)", qbas: "Acertar de primeira uma questão Iniciante ou Básica do banco (uma vez por questão)", qint: "Acertar de primeira uma questão Intermediária do banco (uma vez por questão)", qava: "Acertar de primeira uma questão Avançada ou Especialista do banco (uma vez por questão)", desafio: "Vencer um desafio científico (70% de 10 ou mais questões; uma vez por tema e nível)", coop: "Concluir uma atividade cooperativa com a equipe (70% de acertos; uma vez por tema e nível)" };
export const LAB_PARTES = ["tabela", "ions", "cristal", "lewis", "agua", "metal", "condutividade", "solucoes", "dissolucao", "solubilidade", "propriedades"];
export const MODS_EM = ["atomo", "ions", "ionica", "covalente", "metalica", "octeto", "geometria", "polaridade", "intermoleculares", "cotidiano"];
export const NOVO = () => ({ pts: {}, cartas: {}, temas: {}, mods: {}, lab: {}, qs: {}, qt: {}, des: {}, coop: {}, av: {}, aval: {}, aulas: {}, jogos: { fim: 0, capturas: 0, concluidas: 0, torres: 0 } });
const n = (P, k) => +P.pts[k] || 0;
export const xp = P => Object.keys(PONTOS).reduce((t, k) => t + n(P, k) * PONTOS[k], 0);
const NIVEIS = [["Elétron", 0], ["Átomo", 60], ["Íon", 150], ["Par de elétrons", 280], ["Ligação simples", 450], ["Ligação dupla", 680], ["Ligação tripla", 960], ["Molécula", 1300], ["Retículo cristalino", 1700], ["Rei da Base Química", 2200]];
export function nivel(t){ let i = 0; while (i < NIVEIS.length - 1 && t >= NIVEIS[i + 1][1]) i++; const p = NIVEIS[i + 1]; return { n: i + 1, nome: NIVEIS[i][0], falta: p ? p[1] - t : 0, frac: p ? (t - NIVEIS[i][1]) / (p[1] - NIVEIS[i][1]) : 1, prox: p ? p[0] : null }; }
const acertos = (P, tema) => +((P.temas[tema] || [0, 0])[0]);
const certasDiferentes = P => Object.values(P.cartas).filter(v => v[0] > 0).length;
export const medalhas = P => [
  ["Mestre dos Íons", "Acertar 10 cartas sobre íons", acertos(P, "ions"), 10],
  ["Especialista Covalente", "Acertar 10 cartas de ligação covalente", acertos(P, "covalente"), 10],
  ["Guardião do Octeto", "Acertar 4 cartas da regra do octeto", acertos(P, "octeto"), 4],
  ["Mestre das Ligações Metálicas", "Acertar 3 cartas de ligação metálica", acertos(P, "metalica"), 3],
  ["Explorador da Química", "Acertar cartas dos 7 temas", Object.keys(P.temas).filter(t => acertos(P, t) > 0).length, 7],
  ["Cientista das Ligações", "Acertar cada uma das 78 cartas pelo menos uma vez", certasDiferentes(P), 78],
  ["Arquiteto Molecular", "Acertar 20 questões de geometria molecular no banco", +(P.qt?.geometria) || 0, 20],
  ["Viajante dos Oito Mundos", "Passar as 24 fases da Aventura", Object.values(P.av || {}).filter(x => x > 0).length, 24],
  ["Rei da Base Química", "Terminar 5 partidas (vencendo ou não)", P.jogos.fim, 5],
  ["Estudante das Ligações", "Concluir os 10 módulos do Ensino Médio no Aprender", MODS_EM.filter(k => P.mods[k]?.fim).length, 10],
  ["Cientista do LabLigações", "Concluir as 11 partes do LabLigações", LAB_PARTES.filter(k => P.lab[k]).length, 11]
].map(([t, d, v, a]) => ({ t, d, v: Math.min(v, a), a, ok: v >= a }));
