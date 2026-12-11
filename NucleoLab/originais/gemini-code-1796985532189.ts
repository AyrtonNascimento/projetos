// src/components/tracks/PedagogicalTracksModule.tsx
import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  Compass,
  FileText,
  HelpCircle,
  Languages,
  Lightbulb,
  Target,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { progressService } from '../../services/progressService';

export interface SolvedExample {
  title: string;
  statement: string;
  simpleStatement: string;
  steps: string[];
  finalAnswer: string;
}

export interface ProblemSituation {
  id: string;
  title: string;
  context: string;
  simpleContext: string;
  guidingQuestion: string;
  expectedInsight: string;
}

export interface PedagogicalTrack {
  id: string;
  orderIndex: number;
  title: string;
  bnccCodes: string[];
  enemFocus: string;
  brazilContext: string;
  objectives: string[];
  simpleSummary: string;
  conceptualExplanation: string;
  solvedExamples: SolvedExample[];
  problemSituations: ProblemSituation[];
  references: string[];
  xpReward: number;
}

export const NUCLEO_LAB_TRACKS: PedagogicalTrack[] = [
  {
    id: 'track-1',
    orderIndex: 1,
    title: 'Estrutura atômica e núcleo',
    bnccCodes: ['EM13CNT101', 'EM13CNT301'],
    enemFocus: 'Constituição da matéria, prótons, nêutrons, elétrons e estabilidade nuclear.',
    brazilContext: 'Base conceitual para formação científica no Ensino Médio e olimpíadas de ciências.',
    objectives: [
      'Diferenciar prótons, nêutrons e elétrons quanto a carga, massa relativa e localização no átomo.',
      'Relacionar número atômico (Z) e número de massa (A) à identidade e composição do núcleo.',
      'Compreender como a interação nuclear forte mantém prótons unidos apesar da repulsão elétrica.',
    ],
    simpleSummary:
      'O átomo tem um núcleo no centro com prótons (carga positiva) e nêutrons (sem carga), e elétrons em volta. O número de prótons define de qual elemento estamos falando.',
    conceptualExplanation:
      'Enquanto os elétrons ocupam a eletrosfera e determinam interações químicas, o núcleo concentra quase toda a massa atômica. A repulsão eletrostática entre prótons é superada em curtas distâncias pela força forte.',
    solvedExamples: [
      {
        title: 'Determinação de prótons e nêutrons a partir de Z e A',
        statement: 'Um núcleo atômico possui número atômico Z = 92 e número de massa A = 235. Quantos prótons e nêutrons ele contém?',
        simpleStatement: 'Um núcleo tem Z = 92 e A = 235. Quantos prótons e quantos nêutrons ele tem?',
        steps: [
          'Número de prótons = Z = 92.',
          'Número de nêutrons = A − Z = 235 − 92 = 143.',
        ],
        finalAnswer: '92 prótons e 143 nêutrons.',
      },
    ],
    problemSituations: [
      {
        id: 'p1-1',
        title: 'Por que o núcleo não se espalha pela repulsão elétrica?',
        context: 'Se prótons têm carga positiva e se repelem, núcleos com dezenas de prótons deveriam se desfazer instantaneamente.',
        simpleContext: 'Cargas iguais se empurram. Por que os prótons ficam juntos no núcleo?',
        guidingQuestion: 'Que interação atua a curtíssima distância no núcleo e como os nêutrons contribuem para a coesão?',
        expectedInsight: 'A força nuclear forte atua entre nucleons a distâncias da ordem de femtômetros, compensando a repulsão coulombiana.',
      },
    ],
    references: [
      'HALLIDAY, D.; RESNICK, R.; WALKER, J. Fundamentos de Física: Óptica e Física Moderna.',
      'BRASIL. Base Nacional Comum Curricular (BNCC) — Ciências da Natureza e suas Tecnologias.',
    ],
    xpReward: 50,
  },
  {
    id: 'track-2',
    orderIndex: 2,
    title: 'Isótopos e estabilidade nuclear',
    bnccCodes: ['EM13CNT101', 'EM13CNT105'],
    enemFocus: 'Isótopos do hidrogênio, razão N/Z, estabilidade e produção/manejo de trítio.',
    brazilContext: 'Investigação de isótopos aplicados à ciência, meio ambiente e pesquisa energética.',
    objectives: [
      'Identificar isótopos de um mesmo elemento (mesmo Z, diferente A), incluindo prótio, deutério e trítio.',
      'Analisar a relação entre o número de nêutrons e prótons na estabilidade nuclear.',
      'Reconhecer os cuidados de contenção e manejo do trítio em instalações de pesquisa.',
    ],
    simpleSummary:
      'Isótopos são versões do mesmo elemento com quantidades diferentes de nêutrons. O hidrogênio tem prótio (¹H), deutério (²H) e trítio (³H, que é instável).',
    conceptualExplanation:
      'O prótio (¹H) possui apenas um próton; o deutério (²H) contém um próton e um nêutron; o trítio (³H) contém um próton e dois nêutrons e decai beta com meia-vida de cerca de 12,3 anos, exigindo sistemas fechados e monitorados em pesquisa.',
    solvedExamples: [
      {
        title: 'Comparando prótio, deutério e trítio',
        statement: 'Compare ²H e ³H quanto ao número atômico e ao número de nêutrons.',
        simpleStatement: 'Compare o deutério (²H) e o trítio (³H): o que é igual e o que muda?',
        steps: [
          'Ambos têm Z = 1 (1 próton), pois são isótopos do hidrogênio.',
          'Em ²H, nêutrons = 2 − 1 = 1; em ³H, nêutrons = 3 − 1 = 2.',
        ],
        finalAnswer: 'Mesmo Z = 1; ²H tem 1 nêutron e ³H tem 2 nêutrons.',
      },
    ],
    problemSituations: [
      {
        id: 'p2-1',
        title: 'Manejo seguro de trítio em experimentos',
        context: 'Em experimentos de fusão e traçadores, o trítio é um gás radioativo de baixa energia beta que pode permear materiais se não houver contenção adequada.',
        simpleContext: 'Por que laboratórios precisam de sistemas fechados para lidar com o trítio?',
        guidingQuestion: 'Quais medidas de contenção e monitoramento protegem operadores e o ambiente?',
        expectedInsight: 'Sistemas de vácuo/contenção selados, recuperação de gás e monitoramento radiológico contínuo.',
      },
    ],
    references: [
      'KRANE, K. S. Introductory Nuclear Physics.',
      'IAEA. Tritium Handling and Safety in Fusion Facilities.',
    ],
    xpReward: 50,
  },
  {
    id: 'track-3',
    orderIndex: 3,
    title: 'Radioatividade',
    bnccCodes: ['EM13CNT105', 'EM13CNT309'],
    enemFocus: 'Decaimento alfa, beta e gama, meia-vida, becquerel (Bq), gray (Gy) e radioproteção.',
    brazilContext: 'Medicina nuclear, radiofármacos, controle de qualidade industrial e normas da CNEN.',
    objectives: [
      'Distinguir emissões alfa (α), beta (β) e gama (γ) e suas interações com diferentes materiais.',
      'Calcular massas ou atividades remanescentes usando o conceito de meia-vida.',
      'Diferenciar atividade (Bq) de dose absorvida (Gy) e aplicar princípios de proteção radiológica.',
    ],
    simpleSummary:
      'Núcleos instáveis liberam radiação para buscar estabilidade. Meia-vida é o tempo para metade dos átomos decair. Usamos distância, tempo curto e blindagem para nos proteger.',
    conceptualExplanation:
      'A atividade A mede decaimentos por segundo (1 Bq = 1 s⁻¹), enquanto o gray mede energia absorvida por unidade de massa (1 Gy = 1 J/kg). A interação depende do tipo e energia da radiação e da densidade/espessura do material.',
    solvedExamples: [
      {
        title: 'Cálculo de massa após três meias-vidas',
        statement: 'Uma amostra de 160 g de um radioisótopo passa por 3 meias-vidas. Qual a massa restante?',
        simpleStatement: 'Começamos com 160 g e passamos por 3 meias-vidas. Quanto sobra?',
        steps: [
          '1ª meia-vida: 160 / 2 = 80 g.',
          '2ª meia-vida: 80 / 2 = 40 g; 3ª meia-vida: 40 / 2 = 20 g.',
        ],
        finalAnswer: '20 g restantes.',
      },
    ],
    problemSituations: [
      {
        id: 'p3-1',
        title: 'Escolha de blindagem em laboratório',
        context: 'Uma fonte emissora de raios gama é manipulada em bancada ao lado de uma fonte alfa de baixa energia.',
        simpleContext: 'Por que uma folha de papel basta para alfa, mas não para raios gama?',
        guidingQuestion: 'Como a natureza da radiação determina o material de blindagem mais indicado?',
        expectedInsight: 'Partículas alfa interagem fortemente e param em poucos centímetros no ar ou em papel/pele; raios gama exigem materiais densos e espessos como chumbo ou concreto.',
      },
    ],
    references: [
      'TAUHATA, L. et al. Radioproteção e Dosimetria: Fundamentos.',
      'CNEN. Normas Básicas de Proteção Radiológica.',
    ],
    xpReward: 60,
  },
  {
    id: 'track-4',
    orderIndex: 4,
    title: 'Fissão nuclear',
    bnccCodes: ['EM13CNT106', 'EM13CNT302'],
    enemFocus: 'Fissão do ²³⁵U, reação em cadeia, fator de multiplicação e balanço de ~200 MeV.',
    brazilContext: 'Compreensão física do funcionamento de reatores nucleares de potência.',
    objectives: [
      'Descrever a fissão do ²³⁵U induzida por nêutron, formando núcleos menores e liberando nêutrons e energia.',
      'Explicar o conceito de reação em cadeia controlada em reatores civis.',
      'Interpretar o valor aproximado de 200 MeV por fissão e suas principais parcelas.',
    ],
    simpleSummary:
      'Na fissão, um nêutron atinge um núcleo pesado como o urânio-235, que se divide em dois núcleos menores e solta nêutrons e calor (cerca de 200 MeV por fissão, em média).',
    conceptualExplanation:
      'A absorção de um nêutron pelo ²³⁵U forma um estado excitado instável que se divide em fragmentos de massa intermediária e emite nêutrons. Em um reator nuclear, o controle mantém a reação em regime estável para gerar calor continuamente.',
    solvedExamples: [
      {
        title: 'Energia média em 5 fissões de ²³⁵U',
        statement: 'Considerando o balanço médio aproximado de 200 MeV por fissão, qual a energia aproximada de 5 fissões?',
        simpleStatement: 'Se cada fissão libera cerca de 200 MeV, quanto liberam 5 fissões?',
        steps: [
          'Energia aproximada = 5 × 200 MeV = 1.000 MeV.',
        ],
        finalAnswer: 'Aproximadamente 1.000 MeV (1 GeV).',
      },
    ],
    problemSituations: [
      {
        id: 'p4-1',
        title: 'Estabilidade da reação em cadeia',
        context: 'Cada fissão libera em média mais de um nêutron, mas nem todos causam nova fissão.',
        simpleContext: 'Como manter a reação em cadeia constante em vez de parar ou disparar?',
        guidingQuestion: 'O que acontece quando o fator de multiplicação efetivo é mantido igual a 1?',
        expectedInsight: 'Cada geração de nêutrons produz em média o mesmo número de novas fissões, mantendo a taxa estável.',
      },
    ],
    references: [
      'LAMARSH, J. R.; BARATTA, A. J. Introduction to Nuclear Engineering.',
      'SERWAY, R. A.; JEWETT, J. W. Física para Cientistas e Engenheiros.',
    ],
    xpReward: 60,
  },
  {
    id: 'track-5',
    orderIndex: 5,
    title: 'Fusão nuclear',
    bnccCodes: ['EM13CNT106', 'EM13CNT306'],
    enemFocus: 'Reação ²H + ³H → ⁴He + n + 17,6 MeV, conversão térmica e fusão vs. armas termonucleares.',
    brazilContext: 'Física de plasmas, energia limpa de longo prazo e rigor conceitual sem confusão com radioatividade ou armas.',
    objectives: [
      'Representar a fusão D–T e sua divisão energética aproximada (3,5 MeV no ⁴He e 14,1 MeV no nêutron).',
      'Acompanhar como a energia cinética dos produtos vira calor e pode gerar eletricidade.',
      'Distinguir fusão controlada para geração elétrica de armas termonucleares.',
    ],
    simpleSummary:
      'Na fusão D–T, deutério e trítio se unem a altíssima temperatura e liberam 17,6 MeV (3,5 MeV no hélio e 14,1 MeV no nêutron). Esse movimento vira calor, que pode produzir eletricidade.',
    conceptualExplanation:
      'Vencer a repulsão entre núcleos positivos exige altas energias térmicas. A geração elétrica em reatores de fusão baseia-se na conversão de energia cinética em energia térmica, diferindo radicalmente em finalidade e regime físico de dispositivos bélicos.',
    solvedExamples: [
      {
        title: 'Partilha de energia na fusão D–T',
        statement: 'Na reação ²H + ³H → ⁴He + n + 17,6 MeV, qual fração da energia vai para o nêutron?',
        simpleStatement: 'Dos 17,6 MeV liberados, quanto fica com o nêutron?',
        steps: [
          'Núcleo de hélio-4 recebe ~3,5 MeV e o nêutron recebe ~14,1 MeV.',
          '14,1 / 17,6 ≈ 0,801 (cerca de 80% da energia liberada).',
        ],
        finalAnswer: '14,1 MeV (cerca de 80%).',
      },
    ],
    problemSituations: [
      {
        id: 'p5-1',
        title: 'Energia nuclear não é sinônimo de radioatividade',
        context: 'Estudantes frequentemente associam qualquer energia nuclear à emissão direta de radiação como etapa obrigatória da eletricidade.',
        simpleContext: 'O que gera a eletricidade em um ciclo térmico nuclear: radiação ou calor?',
        guidingQuestion: 'Por que a conversão da energia cinética em energia térmica é central no processo?',
        expectedInsight: 'O calor aquece o fluido de trabalho que aciona turbinas e geradores; radiação não é uma etapa obrigatória para gerar eletricidade.',
      },
    ],
    references: [
      'WESSON, J. Tokamaks.',
      'ITER Organization. Fusion Energy Physics and Plasma Heating.',
    ],
    xpReward: 65,
  },
  {
    id: 'track-6',
    orderIndex: 6,
    title: 'Usinas nucleares',
    bnccCodes: ['EM13CNT106', 'EM13CNT307'],
    enemFocus: 'Cadeia de conversão energética, componentes da usina e cálculos de energia em kWh e distribuição.',
    brazilContext: 'Geração termonuclear no Brasil (Angra 1 e Angra 2, em Angra dos Reis - RJ) e matriz elétrica nacional.',
    objectives: [
      'Identificar a função do reator, combustível, refrigeração, gerador de vapor, turbina, gerador, condensador e rede.',
      'Acompanhar a sequência: energia nuclear → térmica → mecânica → elétrica → distribuição.',
      'Calcular energia em kWh, perdas na transmissão e estimativas de residências e pessoas atendidas.',
    ],
    simpleSummary:
      'Na usina nuclear, o calor do reator ferve água para girar uma turbina, que faz o gerador produzir eletricidade enviada pela rede até as casas.',
    conceptualExplanation:
      'Em reatores do tipo PWR (como Angra 1 e Angra 2), o circuito primário pressurizado transfere calor ao gerador de vapor, produzindo vapor no circuito secundário para acionar turbina e gerador elétrico, com perdas inevitáveis de conversão e transmissão.',
    solvedExamples: [
      {
        title: 'Energia elétrica gerada em 24 horas',
        statement: 'Uma usina com potência elétrica de 1.000 MW opera por 24 h. Qual a energia gerada em kWh?',
        simpleStatement: 'Uma usina de 1.000 MW funciona por 24 horas. Quantos kWh ela produz?',
        steps: [
          '1.000 MW = 1.000.000 kW.',
          'Energia = 1.000.000 kW × 24 h = 24.000.000 kWh.',
        ],
        finalAnswer: '24.000.000 kWh (24 GWh).',
      },
    ],
    problemSituations: [
      {
        id: 'p6-1',
        title: 'Da usina às residências com perdas na rede',
        context: 'Parte da energia gerada é perdida nas linhas de transmissão antes de chegar aos consumidores.',
        simpleContext: 'Se há 5% de perda na transmissão, toda a energia gerada chega às casas?',
        guidingQuestion: 'Como calcular a energia disponível para distribuição e o número estimado de residências atendidas?',
        expectedInsight: 'Multiplica-se a energia gerada por (1 − perda) e divide-se pelo consumo médio residencial no período.',
      },
    ],
    references: [
      'ELETRONUCLEAR. Central Nuclear Almirante Álvaro Alberto — Aspectos Técnicos.',
      'EPE — Empresa de Pesquisa Energética. Balanço Energético Nacional.',
    ],
    xpReward: 65,
  },
  {
    id: 'track-7',
    orderIndex: 7,
    title: 'Aplicações da energia nuclear',
    bnccCodes: ['EM13CNT301', 'EM13CNT309'],
    enemFocus: 'Aplicações médicas, agrícolas, industriais, ambientais e geração de energia elétrica.',
    brazilContext: 'Produção de radiofármacos, radioterapia, irradiação de alimentos e pesquisa em instituições brasileiras.',
    objectives: [
      'Reconhecer aplicações da tecnologia nuclear na saúde (diagnóstico e terapia), indústria, agricultura e ciência.',
      'Avaliar benefícios e cuidados necessários em cada aplicação tecnológica.',
    ],
    simpleSummary:
      'A tecnologia nuclear ajuda em exames médicos, tratamentos de saúde, conservação de alimentos, análises industriais e geração de energia elétrica.',
    conceptualExplanation:
      'Radioisótopos e radiações ionizantes são empregados de forma controlada em diagnóstico por imagem, radioterapia, esterilização de materiais médico-hospitalares, controle de processos industriais e geração firme de eletricidade.',
    solvedExamples: [
      {
        title: 'Escolha de radioisótopo para diagnóstico',
        statement: 'Por que exames de diagnóstico costumam preferir traçadores com meia-vida curta em vez de anos?',
        simpleStatement: 'Em exames médicos, por que é melhor usar isótopos que perdem atividade em poucas horas?',
        steps: [
          'Meia-vida curta permite realizar o exame e reduz a permanência da atividade no organismo.',
          'Facilita o gerenciamento seguro após o procedimento.',
        ],
        finalAnswer: 'Reduz a exposição prolongada e facilita o controle radiológico.',
      },
    ],
    problemSituations: [
      {
        id: 'p7-1',
        title: 'Tecnologia nuclear no cotidiano',
        context: 'Muitas pessoas pensam que energia nuclear se resume a usinas ou bombas, ignorando usos médicos e industriais.',
        simpleContext: 'Onde a tecnologia nuclear aparece no dia a dia além das usinas?',
        guidingQuestion: 'Cite dois exemplos na saúde ou na indústria e explique qual propriedade física é aproveitada.',
        expectedInsight: 'Cintilografia/radioterapia na medicina e inspeção não destrutiva ou esterilização na indústria.',
      },
    ],
    references: [
      'CNEN. Aplicações da Energia Nuclear na Saúde, Agricultura e Indústria.',
      'OPAS / OMS. Radiation Protection and Safe Use in Medicine.',
    ],
    xpReward: 55,
  },
  {
    id: 'track-8',
    orderIndex: 8,
    title: 'Impactos ambientais, sociais e tecnológicos',
    bnccCodes: ['EM13CNT306', 'EM13CNT310'],
    enemFocus: 'Gestão de rejeitos, segurança, matriz energética, ética científica e contexto histórico/humanitário de armas nucleares.',
    brazilContext: 'Debate informado sobre matriz energética brasileira, segurança ambiental, soberania tecnológica e responsabilidade social.',
    objectives: [
      'Analisar impactos ambientais, sociais e econômicos da geração nuclear em comparação a outras fontes.',
      'Compreender a gestão de rejeitos radioativos e a importância da cultura de segurança e transparência.',
      'Refletir sobre o contexto histórico e as consequências humanitárias e ambientais das armas nucleares.',
    ],
    simpleSummary:
      'Toda fonte de energia tem vantagens e desafios. É preciso cuidar dos rejeitos, manter segurança rigorosa e usar a ciência para o bem social e ambiental.',
    conceptualExplanation:
      'A avaliação socioambiental envolve comparar emissões de gases de efeito estufa, uso de território, disponibilidade contínua, gestão de rejeitos e marcos regulatórios, além de reconhecer os graves impactos humanitários e ambientais das armas nucleares.',
    solvedExamples: [
      {
        title: 'Análise multidimensional de uma fonte energética',
        statement: 'Ao avaliar uma fonte de energia para uma região, por que analisar apenas o custo inicial não basta?',
        simpleStatement: 'Por que olhar só o preço inicial não resolve a escolha de uma fonte de energia?',
        steps: [
          'É preciso considerar impactos ambientais, segurança, confiabilidade e gestão de resíduos.',
          'A decisão envolve aspectos técnicos, econômicos e sociais.',
        ],
        finalAnswer: 'A escolha responsável exige equilibrar segurança, meio ambiente, confiabilidade e custo.',
      },
    ],
    problemSituations: [
      {
        id: 'p8-1',
        title: 'Gestão de rejeitos e responsabilidade intergeracional',
        context: 'Materiais radioativos de meia-vida mais longa exigem armazenamento seguro e monitorado ao longo do tempo.',
        simpleContext: 'O que significa cuidar bem dos rejeitos radioativos para o futuro?',
        guidingQuestion: 'Por que a engenharia e a fiscalização pública devem acompanhar todo o ciclo de vida do material?',
        expectedInsight: 'Garante isolamento seguro, prevenção de contaminação e confiança da sociedade.',
      },
    ],
    references: [
      'ONU / UNODA. Humanitarian Impact of Nuclear Weapons.',
      'IPCC. Special Report on Renewable Energy Sources and Climate Change Mitigation.',
    ],
    xpReward: 70,
  },
];

interface PedagogicalTracksModuleProps {
  studentId?: string;
  completedTrackIds?: string[];
  onTrackCompleted?: (trackId: string, xpEarned: number) => void;
}

export const PedagogicalTracksModule: React.FC<PedagogicalTracksModuleProps> = ({
  studentId,
  completedTrackIds = [],
  onTrackCompleted,
}) => {
  const { prefs, setPrefKey, announce } = useAccessibility();
  const [selectedOrder, setSelectedOrder] = useState<number>(1);
  const [localSimpleLang, setLocalSimpleLang] = useState<boolean>(prefs.neuro.simpleLanguage);
  const [revealedInsights, setRevealedInsights] = useState<Record<string, boolean>>({});
  const [localCompleted, setLocalCompleted] = useState<string[]>(completedTrackIds);
  const [savingTrack, setSavingTrack] = useState<boolean>(false);

  const useSimple = prefs.neuro.simpleLanguage || localSimpleLang;

  const activeTrack = useMemo(
    () => NUCLEO_LAB_TRACKS.find((t) => t.orderIndex === selectedOrder) ?? NUCLEO_LAB_TRACKS[0],
    [selectedOrder]
  );

  const isCompleted = localCompleted.includes(activeTrack.id);

  const toggleSimpleMode = () => {
    const next = !useSimple;
    setLocalSimpleLang(next);
    setPrefKey('neuro', 'simpleLanguage', next);
    announce(next ? 'Linguagem simples ativada.' : 'Linguagem técnica padrão ativada.');
  };

  const toggleInsight = (problemId: string) => {
    setRevealedInsights((prev) => ({ ...prev, [problemId]: !prev[problemId] }));
  };

  const handleCompleteTrack = async () => {
    if (isCompleted || savingTrack) return;
    setSavingTrack(true);
    try {
      if (studentId) {
        await progressService.saveModuleProgress({
          studentId,
          moduleId: activeTrack.id,
          moduleTitle: activeTrack.title,
          completionPercent: 100,
          xpReward: activeTrack.xpReward,
        });
      }
      setLocalCompleted((prev) => [...prev, activeTrack.id]);
      announce(`Trilha ${activeTrack.orderIndex} concluída! Você ganhou ${activeTrack.xpReward} XP.`);
      onTrackCompleted?.(activeTrack.id, activeTrack.xpReward);
    } finally {
      setSavingTrack(false);
    }
  };

  return (
    <section
      aria-labelledby="tracks-module-heading"
      className="rounded-2xl border border-cyan-400/30 bg-[#0d203d] p-6 md:p-8 text-slate-50 space-y-6"
    >
      {/* Cabeçalho e Alternância de Linguagem Simples */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-cyan-400/20 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300 border border-cyan-400/30">
            <Compass className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            Módulo Pedagógico • 8 Trilhas • BNCC &amp; ENEM
          </span>
          <h1 id="tracks-module-heading" className="mt-2 text-2xl font-bold text-white">
            Trilhas de Aprendizagem — NUCLEO LAB
          </h1>
          <p className="mt-1 text-sm text-slate-200">
            {useSimple
              ? 'Escolha uma trilha de 1 a 8. Leia os objetivos, veja exemplos prontos e resolva situações do dia a dia.'
              : 'Navegue pelas 8 trilhas estruturadas com objetivos, exemplos resolvidos, situações-problema e referências científicas.'}
          </p>
        </div>

        <button
          type="button"
          aria-pressed={useSimple}
          onClick={toggleSimpleMode}
          className={`nl-btn-min inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold border ${
            useSimple
              ? 'bg-orange-500 text-slate-950 border-orange-300'
              : 'bg-[#132d54] text-cyan-200 border-cyan-400/40 hover:border-orange-400'
          }`}
        >
          <Languages className="h-4 w-4" aria-hidden="true" />
          {useSimple ? 'Linguagem Simples: ATIVA' : 'Ativar Linguagem Simples'}
        </button>
      </header>

      {/* Navegação pelas 8 Trilhas */}
      <nav aria-label="Lista das 8 trilhas pedagógicas">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {NUCLEO_LAB_TRACKS.map((track) => {
            const active = track.orderIndex === activeTrack.orderIndex;
            const done = localCompleted.includes(track.id);
            return (
              <button
                key={track.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setSelectedOrder(track.orderIndex);
                  announce(`Trilha ${track.orderIndex}: ${track.title}.`);
                }}
                className={`nl-btn-min rounded-xl border p-2.5 text-left transition-colors ${
                  active
                    ? 'bg-blue-600 border-cyan-300 text-white'
                    : 'bg-[#071326] border-cyan-400/20 text-slate-200 hover:border-cyan-300'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="text-orange-300">T{track.orderIndex}</span>
                  {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-label="Concluída" />}
                </div>
                <span className="mt-1 block text-xs font-semibold line-clamp-2">{track.title}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Conteúdo da Trilha Selecionada */}
      <article className="rounded-2xl border border-cyan-400/25 bg-[#071326] p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cyan-400/15 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              Trilha {activeTrack.orderIndex} de 8 • BNCC: {activeTrack.bnccCodes.join(', ')}
            </span>
            <h2 className="mt-1 text-2xl font-bold text-white">{activeTrack.title}</h2>
            <p className="mt-1 text-xs text-slate-300">
              <strong>ENEM:</strong> {activeTrack.enemFocus} • <strong>Contexto BR:</strong> {activeTrack.brazilContext}
            </p>
          </div>

          <button
            type="button"
            disabled={isCompleted || savingTrack}
            onClick={handleCompleteTrack}
            className="nl-btn-min inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {isCompleted ? 'Trilha Concluída' : `Concluir Trilha (+${activeTrack.xpReward} XP)`}
          </button>
        </div>

        {/* Explicação Conceitual / Linguagem Simples */}
        <div className="rounded-xl border border-cyan-400/20 bg-[#0d203d] p-4 space-y-1.5">
          <h3 className="text-sm font-bold text-cyan-300">
            {useSimple ? 'Resumo em Linguagem Simples' : 'Explicação Conceitual'}
          </h3>
          <p className="text-sm text-slate-100 leading-relaxed">
            {useSimple ? activeTrack.simpleSummary : activeTrack.conceptualExplanation}
          </p>
        </div>

        {/* Objetivos de Aprendizagem */}
        <div className="rounded-xl border border-cyan-400/20 bg-[#0d203d] p-4 space-y-2">
          <h3 className="text-sm font-bold text-orange-300 flex items-center gap-2">
            <Target className="h-4 w-4" aria-hidden="true" />
            Objetivos de Aprendizagem
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-100">
            {activeTrack.objectives.map((obj, idx) => (
              <li key={idx}>{obj}</li>
            ))}
          </ul>
        </div>

        {/* Exemplos Resolvidos */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-orange-400" aria-hidden="true" />
            Exemplos Resolvidos
          </h3>
          {activeTrack.solvedExamples.map((ex, idx) => (
            <div key={idx} className="rounded-xl border border-cyan-400/20 bg-[#0d203d] p-4 space-y-2">
              <h4 className="text-sm font-bold text-cyan-300">{ex.title}</h4>
              <p className="text-sm text-white">{useSimple ? ex.simpleStatement : ex.statement}</p>
              <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-sm text-slate-200">
                {ex.steps.map((step, sIdx) => (
                  <li key={sIdx}>{step}</li>
                ))}
              </ol>
              <p className="text-xs sm:text-sm font-bold text-emerald-300 pt-1">
                Resposta: {ex.finalAnswer}
              </p>
            </div>
          ))}
        </div>

        {/* Situações-Problema */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            Situações-Problema Investigativas
          </h3>
          {activeTrack.problemSituations.map((prob) => {
            const open = Boolean(revealedInsights[prob.id]);
            return (
              <div key={prob.id} className="rounded-xl border border-orange-400/25 bg-[#0d203d] p-4 space-y-2.5">
                <h4 className="text-sm font-bold text-orange-300">{prob.title}</h4>
                <p className="text-sm text-slate-100">
                  {useSimple ? prob.simpleContext : prob.context}
                </p>
                <p className="text-sm font-semibold text-cyan-200">{prob.guidingQuestion}</p>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggleInsight(prob.id)}
                  className="nl-btn-min rounded-lg border border-cyan-400/40 bg-[#132d54] px-3.5 py-1.5 text-xs font-bold text-cyan-200 hover:border-orange-400"
                >
                  {open ? 'Ocultar síntese orientadora' : 'Ver síntese orientadora'}
                </button>
                {open && (
                  <div className="rounded-lg bg-[#071326] border border-emerald-400/30 p-3 text-xs sm:text-sm text-emerald-200">
                    <strong>Orientação:</strong> {prob.expectedInsight}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Referências Científicas */}
        <div className="rounded-xl border border-cyan-400/15 bg-[#0d203d]/80 p-4 space-y-2">
          <h3 className="text-sm font-bold text-cyan-300 flex items-center gap-2">
            <FileText className="h-4 w-4 text-orange-400" aria-hidden="true" />
            Referências Científicas e Normativas
          </h3>
          <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
            {activeTrack.references.map((ref, idx) => (
              <li key={idx}>{ref}</li>
            ))}
          </ul>
        </div>
      </article>
    </section>
  );
};