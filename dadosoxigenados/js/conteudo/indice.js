/* OxigenoDados 3D · índice das unidades de estudo. Etapa 3: os seis mundos da Jornada do Oxigênio.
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
/* As unidades reaproveitam o texto das unidades do OrganiLab 3D (mesmo id), agrupadas nos seis mundos do OxigenoDados.
   arq: módulo de conteúdo do OrganiLab de onde vem o texto */
const U = (mod, arq, id, t, m, r, x = {}) => ({ mod, arq, id, t, m, r, ...x });
export const UNIDADES = [
  U("cadeias", "fundamentos", "cadeias", "Carbonos e cadeias", "isoctano", "Primário a quaternário; aberta, ramificada, saturada"),
  U("cadeias", "fundamentos", "formulas", "Fórmulas e representações", "butanona", "Molecular, estrutural, condensada e bastão"),
  U("ligacoes", "fundamentos", "ligacoes", "Ligações, hibridização e geometria", "eteno", "Simples, dupla e tripla; sigma e pi; sp³, sp² e sp"),
  U("ligacoes", "fundamentos", "nomes", "Como se forma um nome", "but-2-eno", "Prefixo, infixo, sufixo, numeração e ramos"),
  U("hidroxilas", "oxigenadas", "alcool", "Álcoois", "etanol", "–OH em carbono saturado", { f: "alcool" }),
  U("hidroxilas", "oxigenadas", "fenol", "Fenóis", "fenol", "–OH ligado ao anel aromático", { f: "fenol" }),
  U("hidroxilas", "oxigenadas", "eter", "Éteres", "eter-dietilico", "Oxigênio entre dois carbonos", { f: "eter" }),
  U("hidroxilas", "oxigenadas", "enol", "Enóis", "etenol", "–OH em carbono de dupla e tautomeria", { f: "enol", n: "vestibular" }),
  U("carbonilas", "oxigenadas", "aldeido", "Aldeídos", "acetaldeido", "Carbonila na ponta da cadeia", { f: "aldeido" }),
  U("carbonilas", "oxigenadas", "cetona", "Cetonas", "acetona", "Carbonila entre dois carbonos", { f: "cetona" }),
  U("acidos", "oxigenadas", "acido", "Ácidos carboxílicos", "acido-acetico", "O grupo –COOH", { f: "acido" }),
  U("acidos", "oxigenadas", "ester", "Ésteres", "acetato-de-etila", "Aromas, gorduras e biodiesel", { f: "ester" }),
  U("sintese", "mistas", "achar", "Achar todas as funções", "vanilina", "Ler moléculas com vários grupos"),
  U("sintese", "mistas", "principal", "A função principal", "acido-latico", "Ordem de prioridade da IUPAC"),
  U("sintese", "mistas", "nome-misto", "Nomes com mais de uma função", "gliceraldeido", "Prefixos, cadeia principal e numeração", { n: "vestibular" }),
  U("sintese", "mistas", "remedios", "Moléculas bioativas parecidas", "acido-acetilsalicilico", "Pequenas mudanças, propriedades diferentes")
];
export const daTrilha = t => UNIDADES.filter(u => !u.n || u.n === t);
/* o OrganiLab marca com n: "superior" o que é só do Ensino Superior; aqui isso vale para a trilha de revisão */
const ajustar = u => u && { ...u, q: (u.q || []).map(q => q.n === "superior" ? { ...q, n: "vestibular" } : q) };
export async function carregarUnidade(id){ const u = UNIDADES.find(x => x.id === id); if (!u) return null; const m = await import(`../../../organica/js/conteudo/${u.arq}.js`); return ajustar(m.default[id]); }
/* resumo do que o estudante já fez; feita = passou pelos oito passos e respondeu a todas as questões */
export function resumoUnidade(r){
  if (!r) return { passos: 0, certas: 0, total: 0, feita: false };
  const q = Object.values(r.q || {}), total = r.n || q.length;
  return { passos: (r.p || []).length, certas: Math.max(+r.mel || 0, q.filter(Boolean).length), total, feita: !!r.fim || (r.p || []).length >= 8 && q.length > 0 && q.length >= total };
}
