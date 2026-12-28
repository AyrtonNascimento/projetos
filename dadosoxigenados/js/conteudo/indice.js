/* OxigenoDados 3D · índice das unidades de estudo. Os seis mundos da Jornada chegam na Etapa 3; até lá a lista fica vazia.
   n: "vestibular" = só na trilha de revisão para vestibulares; m = estrutura da miniatura; f = função em destaque; r = resumo de uma linha */
export const TRILHAS = {
  medio: { nome: "Ensino Médio", desc: "Reconhecer as funções oxigenadas, montar estruturas válidas, nomear pela IUPAC e relacionar com o cotidiano. Serve também ao Técnico Integrado e à EJA." },
  vestibular: { nome: "Revisão e vestibulares", desc: "Tudo da outra trilha, com questões de vestibular comentadas, funções mistas e os casos que mais confundem." }
};
export const MODULOS = [
  { id: "cadeias", n: 1, cat: "h", t: "Indicadores, carbonos e cadeia principal", d: "O dado indicador, de 1C a 8C, a face Escolha e os prefixos." },
  { id: "ligacoes", n: 2, cat: "h", t: "Ligações e ramificações", d: "an, en, in, de 1 a 3 radicais, a cadeia mais longa e a ordem alfabética." },
  { id: "hidroxilas", n: 3, cat: "ox", t: "Hidroxilas e éteres", d: "Álcoois, fenóis e éteres: onde está o oxigênio muda tudo." },
  { id: "carbonilas", n: 4, cat: "ox", t: "Carbonilas", d: "Aldeídos e cetonas: o C=O na ponta ou no meio da cadeia." },
  { id: "acidos", n: 5, cat: "ox", t: "Ácidos, ésteres e sais orgânicos", d: "Ácidos carboxílicos, ésteres e sais de ácido carboxílico." },
  { id: "sintese", n: 6, cat: "mix", t: "Síntese IUPAC, cotidiano e laboratório", d: "Rótulos, reatividade e comparação de estruturas." }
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
