/* PlacasLab 3D · índice das unidades de estudo. Na Etapa 1 as listas ficam vazias: a aba Aprender ainda não existe.
   xp.js usa estas funções para somar pontos e contar mundos quando as unidades chegarem (Etapa 3). */
export const TRILHAS = {
  medio: { nome: "Ensino Médio", desc: "Reconhecer as nove funções, contar carbonos e dar o nome com as placas." },
  superior: { nome: "Ensino Superior", desc: "Tudo da outra trilha, com ramificações, enóis, sais e a regra IUPAC de 2013." }
};
export const MODULOS = [], UNIDADES = [];
/* resumo do que o estudante já fez; feita = passou pelos oito passos e respondeu a todas as questões */
export function resumoUnidade(r){
  if (!r) return { passos: 0, certas: 0, total: 0, feita: false };
  const q = Object.values(r.q || {}), total = r.n || q.length;
  return { passos: (r.p || []).length, certas: Math.max(+r.mel || 0, q.filter(Boolean).length), total, feita: !!r.fim || (r.p || []).length >= 8 && q.length > 0 && q.length >= total };
}
