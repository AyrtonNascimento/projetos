-- ============================================================================
-- NUCLEO LAB — Políticas RLS para Avaliações, Questões, Tentativas e Respostas
-- ============================================================================

-- 1. Função auxiliar para verificar papel docente/administrativo sem recursão
create or replace function public.nucleo_is_teacher_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('teacher', 'admin')
  );
$$;

-- 2. Habilita RLS nas tabelas do ciclo avaliativo
alter table public.assessments enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.assessment_answers enable row level security;

-- 3. ASSESSMENTS: estudantes leem avaliações publicadas (abertas ou da sua turma)
drop policy if exists "assessments_select_published_for_students" on public.assessments;
create policy "assessments_select_published_for_students"
on public.assessments
for select
to authenticated
using (
  public.nucleo_is_teacher_or_admin()
  or created_by = auth.uid()
  or (
    is_published = true
    and (
      class_id is null
      or exists (
        select 1
        from public.class_members cm
        where cm.class_id = public.assessments.class_id
          and cm.student_id = auth.uid()
      )
    )
  )
);

-- 4. ASSESSMENT_QUESTIONS: estudantes leem itens de avaliações publicadas visíveis
drop policy if exists "assessment_questions_select_for_published" on public.assessment_questions;
create policy "assessment_questions_select_for_published"
on public.assessment_questions
for select
to authenticated
using (
  public.nucleo_is_teacher_or_admin()
  or exists (
    select 1
    from public.assessments a
    where a.id = public.assessment_questions.assessment_id
      and (
        a.created_by = auth.uid()
        or (
          a.is_published = true
          and (
            a.class_id is null
            or exists (
              select 1
              from public.class_members cm
              where cm.class_id = a.class_id
                and cm.student_id = auth.uid()
            )
          )
        )
      )
  )
);

-- 5. QUESTIONS: estudantes leem questões publicadas vinculadas a avaliações visíveis
drop policy if exists "questions_select_for_students" on public.questions;
create policy "questions_select_for_students"
on public.questions
for select
to authenticated
using (
  public.nucleo_is_teacher_or_admin()
  or author_id = auth.uid()
  or (
    is_published = true
    and exists (
      select 1
      from public.assessment_questions aq
      join public.assessments a on a.id = aq.assessment_id
      where aq.question_id = public.questions.id
        and a.is_published = true
        and (
          a.class_id is null
          or exists (
            select 1
            from public.class_members cm
            where cm.class_id = a.class_id
              and cm.student_id = auth.uid()
          )
        )
    )
  )
);

-- 6. QUESTION_OPTIONS: estudantes leem opções das questões visíveis
drop policy if exists "question_options_select_for_students" on public.question_options;
create policy "question_options_select_for_students"
on public.question_options
for select
to authenticated
using (
  public.nucleo_is_teacher_or_admin()
  or exists (
    select 1
    from public.questions q
    where q.id = public.question_options.question_id
      and (
        q.author_id = auth.uid()
        or (
          q.is_published = true
          and exists (
            select 1
            from public.assessment_questions aq
            join public.assessments a on a.id = aq.assessment_id
            where aq.question_id = q.id
              and a.is_published = true
              and (
                a.class_id is null
                or exists (
                  select 1
                  from public.class_members cm
                  where cm.class_id = a.class_id
                    and cm.student_id = auth.uid()
                )
              )
          )
        )
      )
  )
);

-- 7. ASSESSMENT_ATTEMPTS: estudante lê, cria e atualiza apenas suas próprias tentativas
drop policy if exists "assessment_attempts_select_own" on public.assessment_attempts;
create policy "assessment_attempts_select_own"
on public.assessment_attempts
for select
to authenticated
using (
  student_id = auth.uid()
  or public.nucleo_is_teacher_or_admin()
);

drop policy if exists "assessment_attempts_insert_own" on public.assessment_attempts;
create policy "assessment_attempts_insert_own"
on public.assessment_attempts
for insert
to authenticated
with check (
  student_id = auth.uid()
  and exists (
    select 1
    from public.assessments a
    where a.id = public.assessment_attempts.assessment_id
      and a.is_published = true
      and (
        a.class_id is null
        or exists (
          select 1
          from public.class_members cm
          where cm.class_id = a.class_id
            and cm.student_id = auth.uid()
        )
      )
  )
);

drop policy if exists "assessment_attempts_update_own" on public.assessment_attempts;
create policy "assessment_attempts_update_own"
on public.assessment_attempts
for update
to authenticated
using (
  student_id = auth.uid()
  and submitted_at is null
)
with check (
  student_id = auth.uid()
);

-- 8. ASSESSMENT_ANSWERS: estudante lê, insere e atualiza respostas da própria tentativa aberta
drop policy if exists "assessment_answers_select_own" on public.assessment_answers;
create policy "assessment_answers_select_own"
on public.assessment_answers
for select
to authenticated
using (
  public.nucleo_is_teacher_or_admin()
  or exists (
    select 1
    from public.assessment_attempts att
    where att.id = public.assessment_answers.attempt_id
      and att.student_id = auth.uid()
  )
);

drop policy if exists "assessment_answers_insert_own" on public.assessment_answers;
create policy "assessment_answers_insert_own"
on public.assessment_answers
for insert
to authenticated
with check (
  exists (
    select 1
    from public.assessment_attempts att
    where att.id = public.assessment_answers.attempt_id
      and att.student_id = auth.uid()
      and att.submitted_at is null
  )
);

drop policy if exists "assessment_answers_update_own" on public.assessment_answers;
create policy "assessment_answers_update_own"
on public.assessment_answers
for update
to authenticated
using (
  exists (
    select 1
    from public.assessment_attempts att
    where att.id = public.assessment_answers.attempt_id
      and att.student_id = auth.uid()
      and att.submitted_at is null
  )
)
with check (
  exists (
    select 1
    from public.assessment_attempts att
    where att.id = public.assessment_answers.attempt_id
      and att.student_id = auth.uid()
  )
);