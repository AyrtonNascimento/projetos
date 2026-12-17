/* Índice das unidades de estudo. O texto de cada módulo só é baixado quando a unidade é aberta.
   n: "superior" = só na trilha do Ensino Superior; m = estrutura da miniatura; f = função em destaque; r = resumo de uma linha */
export const TRILHAS = {
  medio: { nome: "Ensino Médio", desc: "Reconhecer funções, nomear, montar cadeias e relacionar com o cotidiano. Serve também para o ENEM, vestibulares e cursos técnicos." },
  superior: { nome: "Ensino Superior", desc: "Tudo da outra trilha, com aprofundamento em cada unidade, mais acidez, estereoquímica, mecanismos, espectroscopia e síntese." }
};
export const MODULOS = [
  { id: "fund", n: 1, cat: "fund", t: "Fundamentos", d: "O carbono, suas ligações, as cadeias, as fórmulas e as bases dos nomes." },
  { id: "ox", n: 2, cat: "ox", t: "Funções oxigenadas", d: "Do álcool do posto ao aroma de banana." },
  { id: "n", n: 3, cat: "n", t: "Funções nitrogenadas", d: "Proteínas, remédios, fibras e fertilizantes." },
  { id: "s", n: 4, cat: "s", t: "Funções sulfuradas", d: "Odores fortes, proteínas e detergentes." },
  { id: "mix", n: 5, cat: "mix", t: "Funções mistas", d: "Duas ou mais funções na mesma molécula: quem manda no nome e nas propriedades." },
  { id: "apr", n: 6, cat: "apr", t: "Aprofundamento", d: "Isomeria, reatividade, identificação e síntese." }
];
const U = (mod, id, t, m, r, x = {}) => ({ mod, id, t, m, r, ...x }), F = (mod, f, t, m, r) => U(mod, f, t, m, r, { f }), S = { n: "superior" };
const TODAS = [
  U("fund", "carbono", "O carbono e a Química Orgânica", "ureia", "Como surgiu a área e por que o carbono forma tantos compostos"),
  U("fund", "ligacoes", "Ligações, hibridização e geometria", "eteno", "Simples, dupla e tripla; sigma e pi; sp³, sp² e sp"),
  U("fund", "cadeias", "Carbonos e cadeias", "isoctano", "Primário a quaternário; aberta, ramificada, saturada"),
  U("fund", "formulas", "Fórmulas e representações", "butanona", "Molecular, estrutural, condensada e bastão"),
  U("fund", "nomes", "Como se forma um nome", "but-2-eno", "Prefixo, infixo, sufixo, numeração e ramos"),
  F("ox", "alcool", "Álcoois", "etanol", "–OH em carbono saturado"), F("ox", "fenol", "Fenóis", "fenol", "–OH ligado ao anel aromático"), F("ox", "eter", "Éteres", "eter-dietilico", "Oxigênio entre dois carbonos"),
  F("ox", "aldeido", "Aldeídos", "acetaldeido", "Carbonila na ponta da cadeia"), F("ox", "cetona", "Cetonas", "acetona", "Carbonila entre dois carbonos"), F("ox", "acido", "Ácidos carboxílicos", "acido-acetico", "O grupo –COOH"),
  F("ox", "ester", "Ésteres", "acetato-de-etila", "Aromas, gorduras e biodiesel"), F("ox", "enol", "Enóis", "etenol", "–OH em carbono de dupla e tautomeria"),
  F("n", "amina", "Aminas", "dietilamina", "Derivadas da amônia, com caráter básico"), F("n", "amida", "Amidas", "acetamida", "Nitrogênio ligado à carbonila"), F("n", "nitrila", "Nitrilas", "acetonitrila", "O grupo –C≡N"),
  F("n", "nitro", "Nitrocompostos", "nitrometano", "O grupo –NO₂"), F("n", "imina", "Iminas", "benzilidenoanilina", "Ligação dupla C=N"), U("n", "outros-n", "Outros grupos com nitrogênio", "cafeina", "Ureia, anéis nitrogenados, cafeína e vitaminas"),
  F("s", "tiol", "Tióis", "etanotiol", "O grupo –SH"), F("s", "sulfeto", "Sulfetos", "sulfeto-de-dimetila", "Enxofre entre dois carbonos"), F("s", "dissulfeto", "Dissulfetos", "dissulfeto-de-dimetila", "A ponte S–S"),
  F("s", "sulfoxido", "Sulfóxidos", "dmso", "Enxofre com um oxigênio"), F("s", "sulfona", "Sulfonas", "dimetilsulfona", "Enxofre com dois oxigênios"), F("s", "sulfonico", "Ácidos sulfônicos", "acido-metanossulfonico", "Ácidos fortes e detergentes"),
  U("s", "outros-s", "Outros compostos com enxofre", "sulfanilamida", "Sulfonamidas, tiofeno e os compostos do alho"),
  U("mix", "achar", "Achar todas as funções", "vanilina", "Ler moléculas com vários grupos"), U("mix", "principal", "A função principal", "acido-latico", "Ordem de prioridade da IUPAC"), U("mix", "nome-misto", "Nomes com mais de uma função", "gliceraldeido", "Prefixos, cadeia principal e numeração"),
  U("mix", "aminoacidos", "Aminoácidos e proteínas", "cisteina", "Amina e ácido juntos; ligação peptídica e ponte S–S"), U("mix", "remedios", "Moléculas bioativas parecidas", "acido-acetilsalicilico", "Pequenas mudanças, propriedades diferentes"),
  U("apr", "isomeria", "Isomeria", "but-2-eno-z", "Mesma fórmula, moléculas diferentes"),
  U("apr", "estereo", "Estereoquímica: R, S, E e Z", "acido-latico", "Configuração e atividade biológica", S), U("apr", "efeitos", "Efeitos eletrônicos e ressonância", "nitrobenzeno", "Indução, deslocalização e estabilidade", S),
  U("apr", "acidez", "Acidez e basicidade", "fenol", "pKa, pH e forma da molécula", S), U("apr", "substituicao", "Mecanismos: SN1, SN2 e eliminação", "metilpropan-2-ol", "Setas curvas e carbocátions", S),
  U("apr", "acila", "Mecanismos na carbonila", "acetato-de-etila", "Adição, esterificação e biodiesel", S), U("apr", "aromaticos", "Reações do anel aromático", "nitrobenzeno", "Substituição eletrofílica e orientação", S),
  U("apr", "espectro", "Espectroscopia", "acido-benzoico", "Infravermelho, RMN e massas para identificar estruturas", S), U("apr", "sintese", "Estrutura, propriedade e síntese", "paracetamol", "Planejar uma molécula e uma rota", S)
];
/* módulos com o texto pronto; os demais entram quando forem escritos */
const PRONTOS = ["fund", "ox", "n", "s", "mix", "apr"];
export const UNIDADES = TODAS.filter(u => PRONTOS.includes(u.mod));
export const daTrilha = t => UNIDADES.filter(u => !u.n || u.n === t);
const ARQ = { fund: "fundamentos", ox: "oxigenadas", n: "nitrogenadas", s: "sulfuradas", mix: "mistas", apr: "aprofundamento" };
export async function carregarUnidade(id){ const u = UNIDADES.find(x => x.id === id); if (!u) return null; const m = await import(`./${ARQ[u.mod]}.js`); return m.default[id]; }
/* resumo do que o estudante já fez; feita = passou pelos oito passos e respondeu a todas as questões */
export function resumoUnidade(r){
  if (!r) return { passos: 0, certas: 0, total: 0, feita: false };
  const q = Object.values(r.q || {}), total = r.n || q.length;
  return { passos: (r.p || []).length, certas: Math.max(+r.mel || 0, q.filter(Boolean).length), total, feita: !!r.fim || (r.p || []).length >= 8 && q.length > 0 && q.length >= total };
}
