-- ============================================================================
-- NUCLEO LAB — Função RPC Segura para Ingresso em Turma por Código de Convite
-- ============================================================================

create or replace function public.join_class_by_invite_code(
  p_invite_code text
)
returns table (
  class_id uuid,
  class_name text,
  already_member boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_normalized_code text := upper(btrim(coalesce(p_invite_code, '')));
  v_class record;
  v_existed boolean := false;
begin
  if v_user_id is null then
    raise exception 'Usuário não autenticado.' using errcode = '28000';
  end if;

  select p.role
    into v_role
  from public.profiles p
  where p.id = v_user_id;

  if v_role is distinct from 'student' then
    raise exception 'Apenas perfis de estudante podem ingressar em turmas por código de convite.'
      using errcode = '42501';
  end if;

  if v_normalized_code = '' then
    raise exception 'Informe um código de convite válido.' using errcode = '22023';
  end if;

  select c.id, c.name
    into v_class
  from public.classes c
  where upper(btrim(c.invite_code)) = v_normalized_code
  limit 1;

  if v_class.id is null then
    raise exception 'Código de convite não encontrado ou inválido.' using errcode = 'P0002';
  end if;

  select exists (
    select 1
    from public.class_members cm
    where cm.class_id = v_class.id
      and cm.student_id = v_user_id
  )
  into v_existed;

  if not v_existed then
    insert into public.class_members (class_id, student_id)
    values (v_class.id, v_user_id)
    on conflict do nothing;
  end if;

  return query
  select
    v_class.id as class_id,
    v_class.name as class_name,
    v_existed as already_member;
end;
$$;

revoke all on function public.join_class_by_invite_code(text) from public;
revoke all on function public.join_class_by_invite_code(text) from anon;
grant execute on function public.join_class_by_invite_code(text) to authenticated;