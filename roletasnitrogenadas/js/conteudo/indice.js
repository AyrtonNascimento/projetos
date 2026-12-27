/* RoletasLab 3D · índice das unidades de estudo. Os seis mundos da Jornada chegam na Etapa 3; até lá a lista fica vazia.
   n: "vestibular" = só na trilha de revisão para vestibulares; m = estrutura da miniatura; f = função em destaque; r = resumo de uma linha */
export const TRILHAS = {
  medio: { nome: "Ensino Médio e Técnico Integrado", desc: "Reconhecer as funções nitrogenadas, montar estruturas válidas, nomear pela IUPAC e relacionar com o cotidiano e com o mundo do trabalho." },
  vestibular: { nome: "Revisão para vestibulares", desc: "Tudo da outra trilha, com questões de vestibular comentadas, moléculas de fármacos e os casos que mais confundem." }
};
export const MODULOS = [
  { id: "cadeias", n: 1, cat: "n", t: "Cadeias e prefixos", d: "De 1C a 8C: o prefixo conta os carbonos da cadeia principal." },
  { id: "ligacoes", n: 2, cat: "n", t: "Ligações e infixos", d: "an, en, in e os giros especiais da roleta 02." },
  { id: "ramos", n: 3, cat: "n", t: "Ramificações e cadeia principal", d: "A cadeia mais longa manda no nome; os ramos vêm em ordem alfabética." },
  { id: "aminas", n: 4, cat: "n", t: "Aminas e nitrocompostos", d: "Derivados da amônia e o grupo –NO₂." },
  { id: "amidas", n: 5, cat: "n", t: "Amidas e nitrilas", d: "Quando o carbono do grupo entra na contagem." },
  { id: "mistas", n: 6, cat: "mix", t: "Funções mistas em fármacos e no cotidiano", d: "Ler moléculas com vários grupos, como a fenilefrina e o paracetamol." }
];
export const UNIDADES = [];
export const daTrilha = t => UNIDADES.filter(u => !u.n || u.n === t);
export async function carregarUnidade(){ return null; }
/* resumo do que o estudante já fez; feita = passou pelos oito passos e respondeu a todas as questões */
export function resumoUnidade(r){
  if (!r) return { passos: 0, certas: 0, total: 0, feita: false };
  const q = Object.values(r.q || {}), total = r.n || q.length;
  return { passos: (r.p || []).length, certas: Math.max(+r.mel || 0, q.filter(Boolean).length), total, feita: !!r.fim || (r.p || []).length >= 8 && q.length > 0 && q.length >= total };
}
