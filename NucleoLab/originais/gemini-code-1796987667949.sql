-- ============================================================================
-- NUCLEO LAB — Políticas RLS para Professores e Administradores
-- ============================================================================

-- 1. Funções auxiliares SECURITY DEFINER (evitam recursão em public.profiles)
create or replace function public.nucleo_is_admin()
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
      and p.role = 'admin'
  );
$$;

create or replace function public.nucleo_is_teacher()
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
      and p.role = 'teacher'
  );
$$;

-- 2. Habilita RLS nas tabelas administrativas e pedagógicas
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.tracks enable row level security;
alter table public.simulators enable row level security;
alter table public.assessments enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.audit_logs enable row level security;

-- ============================================================================
-- 3. PROFILES (Usuários e Papéis)
-- ============================================================================
drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all"
on public.profiles
for all
to authenticated
using (public.nucleo_is_admin())
with check (public.nucleo_is_admin());

drop policy if exists "profiles_teacher_read_students" on public.profiles;
create policy "profiles_teacher_read_students"
on public.profiles
for select
to authenticated
using (
  id = auth.uid()
  or public.nucleo_is_admin()
  or (
    public.nucleo_is_teacher()
    and exists (
      select 1
      from public.class_members cm
      join public.classes c on c.id = cm.class_id
      where cm.student_id = public.profiles.id
        and c.teacher_id = auth.uid()
    )
  )
);

-- ============================================================================
-- 4. CLASSES e CLASS_MEMBERS (Turmas e Matrículas)
-- ============================================================================
drop policy if exists "classes_admin_all" on public.classes;
create policy "classes_admin_all"
on public.classes
for all
to authenticated
using (public.nucleo_is_admin())
with check (public.nucleo_is_admin());

drop policy if exists "classes_teacher_manage_own" on public.classes;
create policy "classes_teacher_manage_own"
on public.classes
for all
to authenticated
using (
  public.nucleo_is_teacher()
  and teacher_id = auth.uid()
)
with check (
  public.nucleo_is_teacher()
  and teacher_id = auth.uid()
);

drop policy if exists "classes_student_select_enrolled" on public.classes;
create policy "classes_student_select_enrolled"
on public.classes
for select
to authenticated
using (
  exists (
    select 1
    from public.class_members cm
    where cm.class_id = public.classes.id
      and cm.student_id = auth.uid()
  )
);

drop policy if exists "class_members_admin_all" on public.class_members;
create policy "class_members_admin_all"
on public.class_members
for all
to authenticated
using (public.nucleo_is_admin())
with check (public.nucleo_is_admin());

drop policy if exists "class_members_teacher_manage_own_classes" on public.class_members;
create policy "class_members_teacher_manage_own_classes"
on public.class_members
for all
to authenticated
using (
  public.nucleo_is_teacher()
  and exists (
    select 1
    from public.classes c
    where c.id = public.class_members.class_id
      and c.teacher_id = auth.uid()
  )
)
with check (
  public.nucleo_is_teacher()
  and exists (
    select 1
    from public.classes c
    where c.id = public.class_members.class_id
      and c.teacher_id = auth.uid()
  )
);

drop policy if exists "class_members_student_read_or_join_own" on public.class_members;
create policy "class_members_student_read_or_join_own"
on public.class_members
for select
to authenticated
using (student_id = auth.uid());

-- ============================================================================
-- 5. QUESTIONS e QUESTION_OPTIONS (Banco de Questões)
-- ============================================================================
drop policy if exists "questions_admin_all" on public.questions;
create policy "questions_admin_all"
on public.questions
for all
to authenticated
using (public.nucleo_is_admin())
with check (public.nucleo_is_admin());

drop policy if exists "questions_teacher_select_bank" on public.questions;
create policy "questions_teacher_select_bank"
on public.questions
for select
to authenticated
using (
  public.nucleo_is_teacher()
  and (is_published = true or author_id = auth.uid())
);

drop policy if exists "questions_teacher_insert_own" on public.questions;
create policy "questions_teacher_insert_own"
on public.questions
for insert
to authenticated
with check (
  public.nucleo_is_teacher()
  and author_id = auth.uid()
);

drop policy if exists "questions_teacher_update_own" on public.questions;
create policy "questions_teacher_update_own"
on public.questions
for update
to authenticated
using (
  public.nucleo_is_teacher()
  and author_id = auth.uid()
)
with check (
  public.nucleo_is_teacher()
  and author_id = auth.uid()
);

drop policy if exists "questions_teacher_delete_own" on public.questions;
create policy "questions_teacher_delete_own"
on public.questions
for delete
to authenticated
using (
  public.nucleo_is_teacher()
  and author_id = auth.uid()
);

drop policy if exists "question_options_admin_all" on public.question_options;
create policy "question_options_admin_all"
on public.question_options
for all
to authenticated
using (public.nucleo_is_admin())
with check (public.nucleo_is_admin());

drop policy if exists "question_options_teacher_manage_own" on public.question_options;
create policy "question_options_teacher_manage_own"
on public.question_options
for all
to authenticated
using (
  public.nucleo_is_teacher()
  and exists (
    select 1
    from public.questions q
    where q.id = public.question_options.question_id
      and q.author_id = auth.uid()
  )
)
with check (
  public.nucleo_is_teacher()
  and exists (
    select 1
    from public.questions q
    where q.id = public.question_options.question_id
      and q.author_id = auth.uid()
  )
);

-- ============================================================================
-- 6. ASSESSMENTS e ASSESSMENT_QUESTIONS (Avaliações dos Professores)
-- ============================================================================
drop policy if exists "assessments_admin_all" on public.assessments;
create policy "assessments_admin_all"
on public.assessments
for all
to authenticated
using (public.nucleo_is_admin())
with check (public.nucleo_is_admin());

drop policy if exists "assessments_teacher_manage_own" on public.assessments;
create policy "assessments_teacher_manage_own"
on public.assessments
for all
to authenticated
using (
  public.nucleo_is_teacher()
  and created_by = auth.uid()
)
with check (
  public.nucleo_is_teacher()
  and created_by = auth.uid()
  and (
    class_id is null
    or exists (
      select 1
      from public.classes c
      where c.id = public.assessments.class_id
        and c.teacher_id = auth.uid()
    )
  )
);

drop policy if exists "assessment_questions_admin_all" on public.assessment_questions;
create policy "assessment_questions_admin_all"
on public.assessment_questions
for all
to authenticated
using (public.nucleo_is_admin())
with check (public.nucleo_is_admin());

drop policy if exists "assessment_questions_teacher_manage_own" on public.assessment_questions;
create policy "assessment_questions_teacher_manage_own"
on public.assessment_questions
for all
to authenticated
using (
  public.nucleo_is_teacher()
  and exists (
    select 1
    from public.assessments a
    where a.id = public.assessment_questions.assessment_id
      and a.created_by = auth.uid()
  )
)
with check (
  public.nucleo_is_teacher()
  and exists (
    select 1
    from public.assessments a
    where a.id = public.assessment_questions.assessment_id
      and a.created_by = auth.uid()
  )
);

-- ============================================================================
-- 7. TRACKS, SIMULATORS e AUDIT_LOGS (Configuração Global e Auditoria)
-- ============================================================================
drop policy if exists "tracks_read_all_authenticated" on public.tracks;
create policy "tracks_read_all_authenticated"
on public.tracks
for select
to authenticated
using (true);

drop policy if exists "tracks_admin_manage_all" on public.tracks;
create policy "tracks_admin_manage_all"
on public.tracks
for all
to authenticated
using (public.nucleo_is_admin())
with check (public.nucleo_is_admin());

drop policy if exists "simulators_read_all" on public.simulators;
create policy "simulators_read_all"
on public.simulators
for select
to anon, authenticated
using (true);

drop policy if exists "simulators_admin_manage_all" on public.simulators;
create policy "simulators_admin_manage_all"
on public.simulators
for all
to authenticated
using (public.nucleo_is_admin())
with check (public.nucleo_is_admin());

drop policy if exists "audit_logs_insert_authenticated" on public.audit_logs;
create policy "audit_logs_insert_authenticated"
on public.audit_logs
for insert
to authenticated
with check (actor_id = auth.uid());

drop policy if exists "audit_logs_admin_select_all" on public.audit_logs;
create policy "audit_logs_admin_select_all"
on public.audit_logs
for select
to authenticated
using (public.nucleo_is_admin());