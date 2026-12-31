/* AzoCartas · índice das unidades de estudo: os seis mundos da Jornada do Nitrogênio, os mesmos do NitrogenoDados 3D.
   n: "vestibular" = só na trilha de revisão para vestibulares; m = estrutura da miniatura; f = função em destaque; r = resumo de uma linha */
export const TRILHAS = {
  medio: { nome: "Ensino Médio e Técnico Integrado", desc: "Reconhecer as funções nitrogenadas, montar estruturas válidas, nomear pela IUPAC e relacionar com o cotidiano e com o mundo do trabalho." },
  vestibular: { nome: "Revisão para vestibulares", desc: "Tudo da outra trilha, com questões de vestibular comentadas, moléculas de fármacos e os casos que mais confundem." }
};
export const MODULOS = [
  { id: "cadeias", n: 1, cat: "n", t: "Cadeias e prefixos", d: "De 1C a 8C: o prefixo conta os carbonos da cadeia principal." },
  { id: "ligacoes", n: 2, cat: "n", t: "Ligações e infixos", d: "an, en, in: o infixo diz que ligação existe entre os carbonos." },
  { id: "ramos", n: 3, cat: "n", t: "Ramificações e cadeia principal", d: "A cadeia mais longa manda no nome; os ramos vêm em ordem alfabética." },
  { id: "aminas", n: 4, cat: "n", t: "Aminas e nitrocompostos", d: "Derivados da amônia e o grupo –NO₂." },
  { id: "amidas", n: 5, cat: "n", t: "Amidas e nitrilas", d: "Quando o carbono do grupo entra na contagem." },
  { id: "mistas", n: 6, cat: "mix", t: "Funções mistas em fármacos e no cotidiano", d: "Ler moléculas com vários grupos, como a fenilefrina e o paracetamol." }
];
/* As unidades reaproveitam o texto das unidades do OrganiLab 3D (mesmo id), agrupadas nos seis mundos do NitrogenoDados.
   arq: módulo de conteúdo do OrganiLab de onde vem o texto */
const U = (mod, arq, id, t, m, r, x = {}) => ({ mod, arq, id, t, m, r, ...x });
export const UNIDADES = [
  U("cadeias", "fundamentos", "cadeias", "Carbonos e cadeias", "isoctano", "Primário a quaternário; aberta, ramificada, saturada"),
  U("cadeias", "fundamentos", "formulas", "Fórmulas e representações", "butanona", "Molecular, estrutural, condensada e bastão"),
  U("ligacoes", "fundamentos", "ligacoes", "Ligações, hibridização e geometria", "eteno", "Simples, dupla e tripla; sigma e pi; sp³, sp² e sp"),
  U("ramos", "fundamentos", "nomes", "Como se forma um nome", "but-2-eno", "Prefixo, infixo, sufixo, numeração e ramos"),
  U("aminas", "nitrogenadas", "amina", "Aminas", "dietilamina", "Derivadas da amônia, com caráter básico", { f: "amina" }),
  U("aminas", "nitrogenadas", "nitro", "Nitrocompostos", "nitrometano", "O grupo –NO₂", { f: "nitro" }),
  U("amidas", "nitrogenadas", "amida", "Amidas", "acetamida", "Nitrogênio ligado à carbonila", { f: "amida" }),
  U("amidas", "nitrogenadas", "nitrila", "Nitrilas", "acetonitrila", "O grupo –C≡N", { f: "nitrila" }),
  U("amidas", "nitrogenadas", "imina", "Iminas", "benzilidenoanilina", "Ligação dupla C=N", { f: "imina", n: "vestibular" }),
  U("mistas", "nitrogenadas", "outros-n", "Outros grupos com nitrogênio", "cafeina", "Ureia, anéis nitrogenados, cafeína e vitaminas"),
  U("mistas", "mistas", "aminoacidos", "Aminoácidos e proteínas", "cisteina", "Amina e ácido juntos; ligação peptídica"),
  U("mistas", "mistas", "achar", "Achar todas as funções", "vanilina", "Ler moléculas com vários grupos"),
  U("mistas", "mistas", "principal", "A função principal", "acido-latico", "Ordem de prioridade da IUPAC"),
  U("mistas", "mistas", "nome-misto", "Nomes com mais de uma função", "gliceraldeido", "Prefixos, cadeia principal e numeração", { n: "vestibular" }),
  U("mistas", "mistas", "remedios", "Moléculas bioativas parecidas", "acido-acetilsalicilico", "Pequenas mudanças, propriedades diferentes")
];
export const daTrilha = t => UNIDADES.filter(u => !u.n || u.n === t);
/* o OrganiLab marca com n: "superior" o que é só do Ensino Superior; aqui isso vale para a trilha de revisão */
const ajustar = u => u && { ...u, q: (u.q || []).map(q => q.n === "superior" ? { ...q, n: "vestibular" } : q) };
export async function carregarUnidade(id){ const u = UNIDADES.find(x => x.id === id); if (!u) return null; const m = await import(`../../../../organica/js/conteudo/${u.arq}.js`); return ajustar(m.default[id]); }
/* resumo do que o estudante já fez; feita = passou pelos oito passos e respondeu a todas as questões */
export function resumoUnidade(r){
  if (!r) return { passos: 0, certas: 0, total: 0, feita: false };
  const q = Object.values(r.q || {}), total = r.n || q.length;
  return { passos: (r.p || []).length, certas: Math.max(+r.mel || 0, q.filter(Boolean).length), total, feita: !!r.fim || (r.p || []).length >= 8 && q.length > 0 && q.length >= total };
}
