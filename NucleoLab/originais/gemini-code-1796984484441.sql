-- ============================================================================
-- NUCLEO LAB — SEED INICIAL (8 TRILHAS, SIMULADORES E DESAFIOS)
-- ============================================================================

insert into public.learning_tracks (order_index, slug, title, summary, bncc_codes, enem_axes, brazil_context)
values
  (1, 'estrutura-atomica-e-nucleo', 'Estrutura atômica e núcleo',
   'Prótons, nêutrons, elétrons, número atômico, número de massa e forças nucleares.',
   array['EM13CNT101', 'EM13CNT301'], array['Ciências da Natureza - Matéria e Energia'],
   'Base para compreender elementos químicos, radioisótopos e energia nuclear.'),
  (2, 'isotopos-e-estabilidade-nuclear', 'Isótopos e estabilidade nuclear',
   'Prótio, deutério, trítio, estabilidade nuclear e produção/manejo de trítio em pesquisa.',
   array['EM13CNT101', 'EM13CNT105'], array['Transformações Químicas e Nucleares'],
   'Relação entre estabilidade nuclear, isótopos estáveis e instáveis e pesquisa científica.'),
  (3, 'radioatividade', 'Radioatividade',
   'Radioatividade natural e artificial, alfa, beta, gama, meia-vida, Bq, Gy e proteção radiológica.',
   array['EM13CNT105', 'EM13CNT309'], array['Radiações, Saúde e Meio Ambiente'],
   'Aplicações em medicina nuclear, radioterapia, indústria e controle radiológico no Brasil.'),
  (4, 'fissao-nuclear', 'Fissão nuclear',
   'Divisão do urânio-235 induzida por nêutrons, reação em cadeia e balanço de ~200 MeV.',
   array['EM13CNT106', 'EM13CNT302'], array['Energia e Transformações Nucleares'],
   'Princípios físicos das centrais nucleares e controle da reação em cadeia.'),
  (5, 'fusao-nuclear', 'Fusão nuclear',
   'Reação deutério-trítio (17,6 MeV), transferência de energia térmica e distinção frente a armas termonucleares.',
   array['EM13CNT106', 'EM13CNT306'], array['Fronteiras da Física e Energia'],
   'Cooperação científica internacional em fusão controlada e rigor conceitual.'),
  (6, 'usinas-nucleares', 'Usinas nucleares',
   'Reator, gerador de vapor, turbina, gerador, condensador, distribuição e cálculos em kWh.',
   array['EM13CNT106', 'EM13CNT307'], array['Geração e Distribuição de Energia'],
   'Geração elétrica termonuclear no Brasil (Complexo Nuclear de Angra dos Reis - RJ).'),
  (7, 'aplicacoes-da-energia-nuclear', 'Aplicações da energia nuclear',
   'Usos na saúde, agricultura, indústria, pesquisa e geração de energia elétrica.',
   array['EM13CNT301', 'EM13CNT309'], array['Ciência, Tecnologia e Sociedade'],
   'Produção de radiofármacos e aplicações tecnológicas em instituições brasileiras.'),
  (8, 'impactos-ambientais-sociais-e-tecnologicos', 'Impactos ambientais, sociais e tecnológicos',
   'Gestão de rejeitos, segurança, matriz energética, ética científica e contexto histórico/humanitário de armas nucleares.',
   array['EM13CNT306', 'EM13CNT310'], array['Sustentabilidade, Ética e Cidadania'],
   'Debate informado sobre matriz energética, segurança radiológica e responsabilidade socioambiental.')
on conflict (slug) do nothing;

insert into public.simulators (slug, name, category, description, scientific_notes, supports_ar, supports_vr)
values
  ('fusao-dt', 'Simulador de Fusão Nuclear (D-T)', 'fusion',
   'Simula ²H + ³H → ⁴He + n + 17,6 MeV, distribuição energética (3,5 MeV e 14,1 MeV) e conversão térmica.',
   'Energia cinética convertida em calor; não confunde radioatividade com geração elétrica.',
   true, true),
  ('fissao-u235', 'Simulador de Fissão Nuclear (²³⁵U)', 'fission',
   'Mostra interação com nêutron, instabilidade, divisão, reação em cadeia e balanço de ~200 MeV.',
   'Valores de energia por fissão são aproximações médias didáticas (~200 MeV).',
   true, true),
  ('radioatividade-meia-vida', 'Laboratório de Radioatividade e Meia-Vida', 'radioactivity',
   'Curva de decaimento exponencial, atividade em Bq, dose em Gy e interação de α, β e γ com blindagens.',
   'Atenção à diferença entre decaimento radioativo/radiação e geração de energia elétrica.',
   true, true),
  ('usina-nuclear-pwr', 'Usina Nuclear Virtual e Balanço em kWh', 'power_plant',
   'Etapas da usina, fluxo energético e cálculo dinâmico de kWh, perdas, residências e pessoas atendidas.',
   'Cálculos baseados em potência, eficiência, tempo de operação e consumo médio.',
   true, true)
on conflict (slug) do nothing;

insert into public.challenges (slug, title, description, badge_name, xp_bonus, criteria)
values
  ('desvende-o-atomo', 'Desvende o átomo', 'Conclua as trilhas de estrutura atômica e isótopos/estabilidade.', 'Medalha Núcleo Atômico', 150, '{"tracks_completed": [1, 2]}'::jsonb),
  ('investigador-radioatividade', 'Investigador da radioatividade', 'Domine decaimento, meia-vida, blindagem e questões de radioatividade.', 'Medalha Guardião Radiológico', 150, '{"track_completed": 3}'::jsonb),
  ('especialista-em-fusao', 'Especialista em fusão', 'Explore o simulador de fusão D-T e conclua a trilha de fusão nuclear.', 'Medalha Plasma Estelar', 200, '{"track_completed": 5}'::jsonb),
  ('cientista-da-fissao', 'Cientista da fissão', 'Analise a fissão do ²³⁵U, o fator de multiplicação e a trilha de fissão.', 'Medalha Reação Controlada', 200, '{"track_completed": 4}'::jsonb),
  ('engenheiro-da-usina', 'Engenheiro da usina', 'Simule o ciclo completo e o balanço em kWh na usina nuclear virtual.', 'Medalha Ciclo Termoelétrico', 200, '{"track_completed": 6}'::jsonb),
  ('mestre-da-energia-nuclear', 'Mestre da energia nuclear', 'Conclua todas as 8 trilhas e os desafios do NUCLEO LAB.', 'Certificado Mestre NUCLEO LAB', 500, '{"all_tracks_completed": true}'::jsonb)
on conflict (slug) do nothing;