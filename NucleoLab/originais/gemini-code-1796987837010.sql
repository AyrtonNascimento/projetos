-- ============================================================================
-- NUCLEO LAB — RLS e RPC Segura para Leitura do Nome do Professor da Turma
-- ============================================================================

alter table public.profiles enable row level security;

-- 1. Política RLS na tabela public.profiles para estudantes matriculados
drop policy if exists "profiles_student_read_enrolled_teachers" on public.profiles;
create policy "profiles_student_read_enrolled_teachers"
on public.profiles
for select
to authenticated
using (
  exists (
    select 1
    from public.classes c
    join public.class_members cm on cm.class_id = c.id
    where c.teacher_id = public.profiles.id
      and cm.student_id = auth.uid()
  )
);

-- 2. (Opcional) Função RPC que expõe APENAS id e full_name dos docentes das turmas do aluno
create or replace function public.get_enrolled_teachers_names(
  p_class_ids uuid[] default null
)
returns table (
  class_id uuid,
  teacher_id uuid,
  teacher_full_name text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    c.id as class_id,
    p.id as teacher_id,
    p.full_name as teacher_full_name
  from public.classes c
  join public.class_members cm on cm.class_id = c.id
  join public.profiles p on p.id = c.teacher_id
  where cm.student_id = auth.uid()
    and (
      p_class_ids is null
      or c.id = any(p_class_ids)
    );
$$;

revoke all on function public.get_enrolled_teachers_names(uuid[]) from public;
revoke all on function public.get_enrolled_teachers_names(uuid[]) from anon;
grant execute on function public.get_enrolled_teachers_names(uuid[]) to authenticated;