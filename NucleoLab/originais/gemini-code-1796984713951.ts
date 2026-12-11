// src/data/nuclearQuestionsSeed.ts
export type NuclearQuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'association'
  | 'ordering'
  | 'essay'
  | 'graph_interpretation'
  | 'enem_contextualized';

export interface NuclearQuestionRecord {
  id: string;
  questionType: NuclearQuestionType;
  difficulty: 'basic' | 'intermediate' | 'advanced';
  topic: string;
  competencyCode: string;
  skillCode: string;
  prompt: string;
  options?: { key: string; text: string }[];
  correctAnswer: string | string[] | Record<string, string>;
  pedagogicalJustification: string;
  distractorsExplanation: Record<string, string>;
  chartPoints?: { tDays: number; massG: number }[];
}

export const NUCLEAR_QUESTIONS_SEED: NuclearQuestionRecord[] = [
  {
    id: 'q-graf-meia-vida-03',
    questionType: 'graph_interpretation',
    difficulty: 'intermediate',
    topic: 'Radioatividade e Meia-Vida',
    competencyCode: 'CA1',
    skillCode: 'H05',
    prompt:
      'A partir da curva de massa remanescente (800 g em t = 0 d; 400 g em t = 4 d; 200 g em t = 8 d; 100 g em t = 12 d), identifique a meia-vida e a massa restante em 20 dias.',
    options: [
      { key: 'A', text: 'Meia-vida de 4 dias; massa restante de 25 g.' },
      { key: 'B', text: 'Meia-vida de 4 dias; massa restante de 50 g.' },
      { key: 'C', text: 'Meia-vida de 8 dias; massa restante de 100 g.' },
      { key: 'D', text: 'Meia-vida de 2 dias; massa restante de 12,5 g.' },
    ],
    correctAnswer: 'A',
    pedagogicalJustification:
      'A massa cai pela metade a cada 4 dias (T½ = 4 dias). Em 20 dias ocorrem 5 meias-vidas: 800 / 2⁵ = 25 g.',
    distractorsExplanation: {
      B: 'Corresponde a 4 meias-vidas (16 dias), não 20 dias.',
      C: 'Confunde 8 dias (duas meias-vidas) com a meia-vida.',
      D: 'Divide o período de 4 dias por 2 sem respaldo na curva.',
    },
    chartPoints: [
      { tDays: 0, massG: 800 },
      { tDays: 4, massG: 400 },
      { tDays: 8, massG: 200 },
      { tDays: 12, massG: 100 },
    ],
  },
  {
    id: 'q-assoc-conceitos-04',
    questionType: 'association',
    difficulty: 'intermediate',
    topic: 'Reações Nucleares, Usinas e Unidades',
    competencyCode: 'CA3',
    skillCode: 'H09',
    prompt:
      'Associe (1) Fusão D–T, (2) Fissão do ²³⁵U, (3) Gerador de vapor e (4) Becquerel (Bq) às definições correspondentes.',
    correctAnswer: {
      '1': 'União de núcleos leves formando ⁴He e nêutron com 17,6 MeV por reação',
      '2': 'Divisão de núcleo pesado induzida por nêutron com ~200 MeV médios',
      '3': 'Troca calor para gerar vapor que aciona turbina e gerador',
      '4': 'Unidade de atividade radioativa (1 decaimento por segundo)',
    },
    pedagogicalJustification:
      'Cada termo corresponde diretamente ao mecanismo físico, componente térmico ou grandeza do SI associada.',
    distractorsExplanation: {
      Bq_vs_Gy: 'Bq mede atividade (dec/s); Gy mede dose absorvida (J/kg).',
    },
  },
];