-- ============================================================================
-- NUCLEO LAB — Suíte de Testes e Verificação de RLS e RPC (Supabase)
-- Executa dentro de uma transação com ROLLBACK ao final (não suja o banco).
-- ============================================================================

begin;

do $$
declare
  v_admin_id      uuid := '11111111-1111-1111-1111-111111111111';
  v_teacher_a_id  uuid := '22222222-2222-2222-2222-222222222222';
  v_teacher_b_id  uuid := '33333333-3333-3333-3333-333333333333';
  v_student_1_id  uuid := '44444444-4444-4444-4444-444444444444';
  v_student_2_id  uuid := '55555555-5555-5555-5555-555555555555';

  v_class_a_id    uuid;
  v_question_id   uuid;
  v_assess_pub_id uuid;
  v_assess_dft_id uuid;
  v_attempt_id    uuid;

  v_count         integer;
  v_rows_affected integer;
  v_rpc_class_id  uuid;
  v_rpc_name      text;
  v_rpc_already   boolean;
  v_teacher_name  text;
  v_caught_error  boolean;
begin
  raise notice '=== INICIANDO VERIFICAÇÃO DE RLS E RPC DO NUCLEO LAB ===';

  -- --------------------------------------------------------------------------
  -- 0. PREPARAÇÃO DE DADOS DE TESTE (como superuser/postgres antes de trocar role)
  -- --------------------------------------------------------------------------
  insert into auth.users (id, email)
  values
    (v_admin_id, 'admin.teste@nucleolab.local'),
    (v_teacher_a_id, 'profa.teste@nucleolab.local'),
    (v_teacher_b_id, 'profb.teste@nucleolab.local'),
    (v_student_1_id, 'aluno1.teste@nucleolab.local'),
    (v_student_2_id, 'aluno2.teste@nucleolab.local')
  on conflict (id) do nothing;

  insert into public.profiles (id, full_name, role)
  values
    (v_admin_id, 'Admin Teste', 'admin'),
    (v_teacher_a_id, 'Prof. Ana Química', 'teacher'),
    (v_teacher_b_id, 'Prof. Bruno Física', 'teacher'),
    (v_student_1_id, 'Estudante Clara', 'student'),
    (v_student_2_id, 'Estudante Lucas', 'student')
  on conflict (id) do update
    set full_name = excluded.full_name,
        role = excluded.role;

  -- --------------------------------------------------------------------------
  -- 1. TESTES COMO PROFESSOR A (Criação de Turma, Questão e Avaliações)
  -- --------------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', v_teacher_a_id::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into public.classes (teacher_id, name, description, invite_code)
  values (v_teacher_a_id, 'Turma Radioatividade 3A', 'Turma de teste RLS', 'NL-TEST9')
  returning id into v_class_a_id;

  assert v_class_a_id is not null, 'FALHA [1.1]: Professor A não conseguiu criar sua turma.';

  insert into public.questions (
    author_id, question_type, difficulty, topic, prompt,
    correct_answer_payload, pedagogical_justification, is_published
  )
  values (
    v_teacher_a_id, 'multiple_choice', 'basic', 'Meia-vida',
    'Questão teste de meia-vida', '"A"'::jsonb,
    'Justificativa científica de teste.', true
  )
  returning id into v_question_id;

  assert v_question_id is not null, 'FALHA [1.2]: Professor A não conseguiu cadastrar questão.';

  insert into public.question_options (question_id, option_key, option_text, is_correct, order_index)
  values
    (v_question_id, 'A', 'Alternativa correta', true, 1),
    (v_question_id, 'B', 'Distrator', false, 2);

  -- Avaliação publicada vinculada à Turma A
  insert into public.assessments (title, created_by, class_id, is_published)
  values ('Avaliação Publicada Turma 3A', v_teacher_a_id, v_class_a_id, true)
  returning id into v_assess_pub_id;

  -- Avaliação em rascunho (is_published = false)
  insert into public.assessments (title, created_by, class_id, is_published)
  values ('Rascunho Secreto Turma 3A', v_teacher_a_id, v_class_a_id, false)
  returning id into v_assess_dft_id;

  insert into public.assessment_questions (assessment_id, question_id, order_index, points)
  values (v_assess_pub_id, v_question_id, 1, 2.0);

  raise notice 'OK [1]: Professor A criou turma, questão, opções e avaliações.';

  -- --------------------------------------------------------------------------
  -- 2. TESTES COMO PROFESSOR B (Isolamento entre docentes)
  -- --------------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', v_teacher_b_id::text, 'role', 'authenticated')::text, true);

  update public.classes
     set name = 'Turma Invadida'
   where id = v_class_a_id;
  get diagnostics v_rows_affected = row_count;
  assert v_rows_affected = 0, 'FALHA [2.1]: Professor B alterou turma de outro docente!';

  delete from public.questions where id = v_question_id;
  get diagnostics v_rows_affected = row_count;
  assert v_rows_affected = 0, 'FALHA [2.2]: Professor B excluiu questão de outro docente!';

  -- Professor B não deve conseguir usar join_class_by_invite_code
  v_caught_error := false;
  begin
    perform * from public.join_class_by_invite_code('NL-TEST9');
  exception when others then
    v_caught_error := true;
  end;
  assert v_caught_error, 'FALHA [2.3]: RPC join_class_by_invite_code permitiu ingresso de não-estudante!';

  raise notice 'OK [2]: Isolamento entre professores e bloqueio de RPC para docentes validados.';

  -- --------------------------------------------------------------------------
  -- 3. TESTES COMO ESTUDANTE 1 (Antes e Depois do Código de Convite)
  -- --------------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', v_student_1_id::text, 'role', 'authenticated')::text, true);

  -- Antes de entrar na turma, não deve ver a avaliação restrita à Turma 3A
  select count(*) into v_count
    from public.assessments
   where id in (v_assess_pub_id, v_assess_dft_id);
  assert v_count = 0, 'FALHA [3.1]: Estudante não matriculado visualizou avaliação restrita/rascunho!';

  -- Testa código inexistente
  v_caught_error := false;
  begin
    perform * from public.join_class_by_invite_code('NL-INVALIDO');
  exception when others then
    v_caught_error := true;
  end;
  assert v_caught_error, 'FALHA [3.2]: RPC aceitou código inexistente!';

  -- Ingressa na turma com espaços e minúsculas para testar normalização
  select class_id, class_name, already_member
    into v_rpc_class_id, v_rpc_name, v_rpc_already
    from public.join_class_by_invite_code('  nl-test9 ');

  assert v_rpc_class_id = v_class_a_id and v_rpc_already = false,
    'FALHA [3.3]: Ingresso inicial via join_class_by_invite_code falhou.';

  -- Segunda chamada deve ser idempotente (already_member = true)
  select already_member
    into v_rpc_already
    from public.join_class_by_invite_code('NL-TEST9');
  assert v_rpc_already = true,
    'FALHA [3.4]: Segunda chamada da RPC não sinalizou already_member = true.';

  -- Agora matriculado: deve ler o nome do professor responsável
  select p.full_name into v_teacher_name
    from public.profiles p
   where p.id = v_teacher_a_id;
  assert v_teacher_name = 'Prof. Ana Química',
    'FALHA [3.5]: Estudante matriculado não conseguiu ler full_name do professor!';

  -- Deve ver APENAS a avaliação publicada (1), nunca o rascunho (0)
  select count(*) into v_count
    from public.assessments
   where id in (v_assess_pub_id, v_assess_dft_id);
  assert v_count = 1,
    'FALHA [3.6]: Estudante matriculado deveria ver 1 avaliação publicada e 0 rascunhos.';

  -- Deve ler a questão e suas alternativas
  select count(*) into v_count
    from public.question_options
   where question_id = v_question_id;
  assert v_count = 2,
    'FALHA [3.7]: Estudante não conseguiu ler as alternativas da questão.';

  -- Cria tentativa e registra resposta
  insert into public.assessment_attempts (assessment_id, student_id)
  values (v_assess_pub_id, v_student_1_id)
  returning id into v_attempt_id;

  assert v_attempt_id is not null, 'FALHA [3.8]: Estudante não conseguiu iniciar tentativa.';

  insert into public.assessment_answers (attempt_id, question_id, answer_payload)
  values (v_attempt_id, v_question_id, '"A"'::jsonb);

  raise notice 'OK [3]: Estudante 1 ingressou via RPC, leu docente/avaliação/questão e gravou resposta.';

  -- --------------------------------------------------------------------------
  -- 4. TESTES COMO ESTUDANTE 2 (Isolamento entre estudantes)
  -- --------------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', v_student_2_id::text, 'role', 'authenticated')::text, true);

  select count(*) into v_count
    from public.assessment_attempts
   where id = v_attempt_id;
  assert v_count = 0, 'FALHA [4.1]: Estudante 2 visualizou tentativa de Estudante 1!';

  select count(*) into v_count
    from public.assessment_answers
   where attempt_id = v_attempt_id;
  assert v_count = 0, 'FALHA [4.2]: Estudante 2 visualizou respostas de Estudante 1!';

  raise notice 'OK [4]: Isolamento entre estudantes validado.';

  -- --------------------------------------------------------------------------
  -- 5. TESTES COMO ADMINISTRADOR (Governança Global)
  -- --------------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin_id::text, 'role', 'authenticated')::text, true);

  select count(*) into v_count
    from public.assessments
   where id in (v_assess_pub_id, v_assess_dft_id);
  assert v_count = 2, 'FALHA [5.1]: Administrador não visualizou todas as avaliações (publicada e rascunho).';

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_admin_id, 'verify_rls_suite', 'system', v_class_a_id, '{"status":"ok"}'::jsonb);

  select count(*) into v_count
    from public.audit_logs
   where actor_id = v_admin_id and action = 'verify_rls_suite';
  assert v_count = 1, 'FALHA [5.2]: Administrador não conseguiu inserir/ler audit_logs.';

  raise notice 'OK [5]: Permissões globais de administrador validadas.';
  raise notice '=== TODOS OS TESTES PASSARAM COM SUCESSO! ===';
end $$;

-- Reverte todos os registros fictícios criados durante o teste
rollback;