-- ============================================================================
-- NUCLEO LAB — Seed Inicial Idempotente (Trilhas, Simuladores, Questões e Avaliação)
-- ============================================================================

begin;

-- 1. TRILHAS PEDAGÓGICAS (8 trilhas estruturadas)
insert into public.tracks (id, order_index, title, description, bncc_codes, xp_reward)
values
  (
    '10000000-0000-0000-0000-000000000001',
    1,
    'Estrutura atômica e núcleo',
    'Prótons, nêutrons, elétrons, número atômico (Z), número de massa (A) e interação nuclear forte.',
    array['EM13CNT101', 'EM13CNT301'],
    50
  ),
  (
    '10000000-0000-0000-0000-000000000002',
    2,
    'Isótopos e estabilidade nuclear',
    'Isótopos do hidrogênio (prótio, deutério e trítio), razão N/Z e contenção segura de trítio.',
    array['EM13CNT101', 'EM13CNT105'],
    50
  ),
  (
    '10000000-0000-0000-0000-000000000003',
    3,
    'Radioatividade',
    'Emissões alfa, beta e gama, decaimento exponencial, meia-vida, Becquerel (Bq), Gray (Gy) e proteção radiológica.',
    array['EM13CNT105', 'EM13CNT309'],
    60
  ),
  (
    '10000000-0000-0000-0000-000000000004',
    4,
    'Fissão nuclear',
    'Fissão do U-235 induzida por nêutrons, reação em cadeia controlada e balanço médio de ~200 MeV por fissão.',
    array['EM13CNT106', 'EM13CNT302'],
    60
  ),
  (
    '10000000-0000-0000-0000-000000000005',
    5,
    'Fusão nuclear',
    'Reação D-T (17,6 MeV: 3,5 MeV no He-4 e 14,1 MeV no nêutron), conversão térmica e distinção entre geração elétrica e armas termonucleares.',
    array['EM13CNT106', 'EM13CNT306'],
    65
  ),
  (
    '10000000-0000-0000-0000-000000000006',
    6,
    'Usinas nucleares',
    'Cadeia de conversão energética (nuclear -> térmica -> mecânica -> elétrica), circuito PWR e cálculos em kWh.',
    array['EM13CNT106', 'EM13CNT307'],
    65
  ),
  (
    '10000000-0000-0000-0000-000000000007',
    7,
    'Aplicações da energia nuclear',
    'Medicina nuclear, radiofármacos, radioterapia, irradiação de alimentos e inspeção industrial.',
    array['EM13CNT301', 'EM13CNT309'],
    55
  ),
  (
    '10000000-0000-0000-0000-000000000008',
    8,
    'Impactos ambientais, sociais e tecnológicos',
    'Gestão de rejeitos radioativos, segurança, matriz energética brasileira e impactos humanitários e ambientais de armas nucleares.',
    array['EM13CNT306', 'EM13CNT310'],
    70
  )
on conflict (id) do update
  set order_index = excluded.order_index,
      title = excluded.title,
      description = excluded.description,
      bncc_codes = excluded.bncc_codes,
      xp_reward = excluded.xp_reward;

-- 2. SIMULADORES INTERATIVOS E XR
insert into public.simulators (slug, name, description, is_enabled, supports_ar, supports_vr)
values
  (
    'fusao-dt',
    'Simulador de Fusão Nuclear (Deutério–Trítio)',
    'Visualiza a reação ²H + ³H → ⁴He + n + 17,6 MeV, temperaturas de plasma e conversão térmica.',
    true,
    true,
    true
  ),
  (
    'fissao-u235',
    'Simulador de Fissão Nuclear e Reação em Cadeia (²³⁵U)',
    'Controla barras de controle, moderador e fator de multiplicação efetivo em reatores térmicos.',
    true,
    true,
    false
  ),
  (
    'radioatividade-meia-vida',
    'Laboratório de Radioatividade, Meia-Vida e Blindagem',
    'Compara penetração de partículas alfa, beta e raios gama, atividade (Bq) e dose absorvida (Gy).',
    true,
    false,
    false
  ),
  (
    'usina-nuclear-pwr',
    'Simulador de Usina Termonuclear (Ciclo PWR)',
    'Acompanha o fluxo energético do reator até a rede elétrica com cálculo em kWh e residências atendidas.',
    true,
    true,
    true
  ),
  (
    'visor-nuclear-xr',
    'Explorador Molecular e Nuclear 3D / AR / VR',
    'Inspeção espacial acessível de isótopos, núcleos atômicos e componentes do reator.',
    true,
    true,
    true
  )
on conflict (slug) do update
  set name = excluded.name,
      description = excluded.description,
      is_enabled = excluded.is_enabled,
      supports_ar = excluded.supports_ar,
      supports_vr = excluded.supports_vr;

-- 3. QUESTÕES MODELO COMENTADAS (author_id nullable para itens institucionais)
insert into public.questions (
  id, track_id, question_type, difficulty, topic, competency_code, skill_code,
  prompt, correct_answer_payload, pedagogical_justification, distractors_explanation,
  xp_reward, is_published
)
values
  -- Questão 1: Contextualizada ENEM (Meia-vida)
  (
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000003',
    'enem_contextualized',
    'intermediate',
    'Radioatividade e Meia-Vida',
    'CA1',
    'H05',
    'Em um serviço de medicina nuclear, uma amostra de 640 mg de um radioisótopo utilizado em diagnóstico apresenta meia-vida de 6 horas. Para controle de descarte seguro, a equipe monitora o decaimento até que a massa remanescente seja igual ou inferior a 20 mg. Quantas horas são necessárias para atingir exatamente 20 mg?',
    '"C"'::jsonb,
    'A cada meia-vida de 6 horas a massa cai pela metade: 640 → 320 (6 h) → 160 (12 h) → 80 (18 h) → 40 (24 h) → 20 mg (30 h). São 5 meias-vidas: 5 × 6 h = 30 horas.',
    '{
      "A": "Corresponde a apenas 3 meias-vidas (18 h), restando ainda 80 mg.",
      "B": "Corresponde a 4 meias-vidas (24 h), restando 40 mg.",
      "D": "Corresponde a 6 meias-vidas (36 h), restando 10 mg.",
      "E": "Resultado de divisão linear incorreta (640 / 20 = 32) em vez de decaimento exponencial."
    }'::jsonb,
    40,
    true
  ),
  -- Questão 2: Múltipla Escolha (Fusão D-T e conversão térmica)
  (
    '20000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000005',
    'multiple_choice',
    'intermediate',
    'Fusão Nuclear (Deutério–Trítio)',
    'CA1',
    'H06',
    'Na reação de fusão entre deutério e trítio (²H + ³H → ⁴He + n), liberam-se aproximadamente 17,6 MeV sob a forma de energia cinética dos produtos (~3,5 MeV no núcleo de hélio-4 e ~14,1 MeV no nêutron). Em um conceito de usina de fusão para geração de eletricidade, qual etapa física permite aproveitar essa energia?',
    '"B"'::jsonb,
    'A energia cinética das partículas produzidas na fusão é convertida em energia térmica (calor) no envoltório/blanket do reator, aquecendo um fluido de trabalho que aciona turbinas e geradores elétricos.',
    '{
      "A": "Nêutrons não possuem carga elétrica para induzir corrente diretamente por atração eletrostática em placas.",
      "C": "Fusão controlada para geração elétrica opera por conversão térmica, não por detonação termonuclear.",
      "D": "A emissão de radiação ionizante não é etapa obrigatória para gerar eletricidade em ciclos térmicos."
    }'::jsonb,
    35,
    true
  ),
  -- Questão 3: Verdadeiro ou Falso (Unidades Bq e Gy e Radioproteção)
  (
    '20000000-0000-0000-0000-000000000003',
    '10000000-0000-0000-0000-000000000003',
    'true_false',
    'basic',
    'Grandezas Radiológicas e Proteção',
    'CA1',
    'H03',
    'Analise as afirmativas sobre grandezas físicas da radioatividade e princípios de proteção radiológica:',
    '{"I": true, "II": true, "III": false}'::jsonb,
    'Becquerel (Bq) expressa atividade (1 decaimento/s) e Gray (Gy) expressa dose absorvida (1 J/kg). Tempo reduzido, maior distância e blindagem adequada diminuem a exposição. Partículas alfa são barradas por papel ou pele, ao contrário dos raios gama.',
    '{
      "I": "I. O becquerel (Bq) mede atividade da fonte (desintegrações por segundo) e o gray (Gy) mede dose absorvida (J/kg).",
      "II": "II. Reduzir o tempo de exposição, aumentar a distância da fonte e interpor blindagem adequada são pilares da radioproteção.",
      "III": "III. Partículas alfa atravessam chapas grossas de chumbo com mais facilidade do que raios gama."
    }'::jsonb,
    35,
    true
  ),
  -- Questão 4: Associação de Conceitos (Componentes de Usina Nuclear)
  (
    '20000000-0000-0000-0000-000000000004',
    '10000000-0000-0000-0000-000000000006',
    'association',
    'basic',
    'Componentes de Usina Termonuclear (PWR)',
    'CA1',
    'H07',
    'Associe cada componente de uma usina nuclear (Coluna I) à sua respectiva função na cadeia de geração elétrica (Coluna II):',
    '{
      "1": "Transfere calor do circuito primário para produzir vapor no circuito secundário",
      "2": "Converte energia térmica e de pressão do vapor em energia mecânica de rotação",
      "3": "Transforma a energia mecânica do eixo em energia elétrica para a rede",
      "4": "Resfria o vapor após a turbina, retornando-o ao estado líquido"
    }'::jsonb,
    'Em um reator PWR, o gerador de vapor isola o circuito primário do secundário; o vapor gira a turbina (energia mecânica), que aciona o gerador elétrico, enquanto o condensador fecha o ciclo térmico.',
    '{
      "1": "Gerador de vapor → Transfere calor do circuito primário para produzir vapor no circuito secundário",
      "2": "Turbina → Converte energia térmica e de pressão do vapor em energia mecânica de rotação",
      "3": "Gerador elétrico → Transforma a energia mecânica do eixo em energia elétrica para a rede",
      "4": "Condensador → Resfria o vapor após a turbina, retornando-o ao estado líquido"
    }'::jsonb,
    40,
    true
  )
on conflict (id) do update
  set track_id = excluded.track_id,
      question_type = excluded.question_type,
      difficulty = excluded.difficulty,
      topic = excluded.topic,
      competency_code = excluded.competency_code,
      skill_code = excluded.skill_code,
      prompt = excluded.prompt,
      correct_answer_payload = excluded.correct_answer_payload,
      pedagogical_justification = excluded.pedagogical_justification,
      distractors_explanation = excluded.distractors_explanation,
      xp_reward = excluded.xp_reward,
      is_published = excluded.is_published;

-- 4. ALTERNATIVAS DAS QUESTÕES DE MÚLTIPLA ESCOLHA / ENEM
delete from public.question_options
where question_id in (
  '20000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000002'
);

insert into public.question_options (question_id, option_key, option_text, is_correct, order_index)
values
  -- Opções Questão 1
  ('20000000-0000-0000-0000-000000000001', 'A', '18 horas', false, 1),
  ('20000000-0000-0000-0000-000000000001', 'B', '24 horas', false, 2),
  ('20000000-0000-0000-0000-000000000001', 'C', '30 horas', true, 3),
  ('20000000-0000-0000-0000-000000000001', 'D', '36 horas', false, 4),
  ('20000000-0000-0000-0000-000000000001', 'E', '192 horas', false, 5),

  -- Opções Questão 2
  ('20000000-0000-0000-0000-000000000002', 'A', 'Captura eletrostática direta dos nêutrons livres em placas metálicas frias.', false, 1),
  ('20000000-0000-0000-0000-000000000002', 'B', 'Conversão da energia cinética dos produtos em energia térmica para acionar um ciclo de geração elétrica.', true, 2),
  ('20000000-0000-0000-0000-000000000002', 'C', 'Detonação termonuclear pulsada em câmara aberta sem fluido de trabalho.', false, 3),
  ('20000000-0000-0000-0000-000000000002', 'D', 'Ionização direta da rede elétrica de alta tensão pela radiação alfa.', false, 4);

-- 5. AVALIAÇÃO ABERTA DEMONSTRATIVA (Visível para qualquer estudante autenticado)
insert into public.assessments (
  id, title, description, class_id, time_limit_minutes, is_published
)
values (
  '30000000-0000-0000-0000-000000000001',
  'Avaliação Diagnóstica — Fundamentos Nucleares, Radioatividade e Usinas',
  'Atividade diagnóstica aberta do NUCLEO LAB cobrindo meia-vida, grandezas radiológicas (Bq e Gy), fusão D–T e ciclo térmico de usinas nucleares.',
  null,
  null,
  true
)
on conflict (id) do update
  set title = excluded.title,
      description = excluded.description,
      time_limit_minutes = excluded.time_limit_minutes,
      is_published = excluded.is_published;

delete from public.assessment_questions
where assessment_id = '30000000-0000-0000-0000-000000000001';

insert into public.assessment_questions (assessment_id, question_id, order_index, points)
values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 1, 2.5),
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 2, 2.5),
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000003', 3, 2.5),
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000004', 4, 2.5);

commit;