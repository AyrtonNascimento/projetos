-- =====================================================================
-- APROVAÊ — Fase 1: identidade, perfis, autenticação e registro
-- Executar no SQL Editor do Supabase (ou via `supabase db push`).
-- Idempotente o suficiente para ser reexecutado em um projeto novo.
-- =====================================================================

-- ---------- Tipos ----------
do $$ begin
  create type public.perfil_usuario as enum ('estudante', 'professor', 'instituicao', 'admin');
exception when duplicate_object then null; end $$;

-- ---------- Perfis ----------
create table if not exists public.profiles (
  id                     uuid primary key references auth.users (id) on delete cascade,
  email                  text not null,
  nome_completo          text not null check (char_length(nome_completo) between 3 and 150),
  data_nascimento        date not null check (data_nascimento between date '1900-01-01' and current_date),
  perfil                 public.perfil_usuario not null default 'estudante',
  instituicao            text check (char_length(instituicao) <= 200),
  uf                     char(2) not null,
  municipio              text not null,
  municipio_ibge         integer,
  -- LGPD art. 14: dados do responsável quando o titular é criança (< 12 anos)
  responsavel_nome       text,
  responsavel_email      text,
  termos_versao          text not null,
  termos_aceitos_em      timestamptz not null default now(),
  deve_trocar_senha      boolean not null default false,
  ativo                  boolean not null default true,
  preferencias_acessibilidade jsonb not null default '{}'::jsonb,
  criado_em              timestamptz not null default now(),
  atualizado_em          timestamptz not null default now()
);

create index if not exists profiles_perfil_idx on public.profiles (perfil);
create index if not exists profiles_nome_idx on public.profiles (lower(nome_completo));

-- ---------- Registro de atividades (auditoria) ----------
create table if not exists public.registro_atividades (
  id          bigint generated always as identity primary key,
  ator_id     uuid references auth.users (id) on delete set null,
  acao        text not null,
  alvo_id     uuid,
  detalhes    jsonb not null default '{}'::jsonb,
  criado_em   timestamptz not null default now()
);
create index if not exists registro_atividades_criado_idx on public.registro_atividades (criado_em desc);

-- ---------- Disciplinas (estrutura para expansão) ----------
create table if not exists public.disciplinas (
  id          smallint generated always as identity primary key,
  slug        text not null unique,
  nome        text not null unique,
  area        text not null,
  ativa       boolean not null default false,
  ordem       smallint not null default 0,
  criado_em   timestamptz not null default now()
);

insert into public.disciplinas (slug, nome, area, ativa, ordem) values
  ('quimica',    'Química',    'Ciências da Natureza e suas Tecnologias', true,  1),
  ('fisica',     'Física',     'Ciências da Natureza e suas Tecnologias', false, 2),
  ('biologia',   'Biologia',   'Ciências da Natureza e suas Tecnologias', false, 3),
  ('matematica', 'Matemática', 'Matemática e suas Tecnologias',           false, 4),
  ('linguagens', 'Linguagens', 'Linguagens, Códigos e suas Tecnologias',  false, 5),
  ('humanas',    'Ciências Humanas', 'Ciências Humanas e suas Tecnologias', false, 6)
on conflict (slug) do nothing;

-- =====================================================================
-- Funções auxiliares
-- =====================================================================

-- É administrador ativo? (security definer evita recursão nas políticas de RLS)
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and perfil = 'admin' and ativo
  );
$$;

-- Chamada feita por serviço confiável?
--  * service_role (script de criação do administrador, Edge Functions);
--  * sem JWT nenhum (SQL Editor / manutenção pelo dono do banco).
-- Obs.: anon não tem privilégio de UPDATE em profiles, então "sem uid" não é brecha.
-- (Não usar current_user: dentro de security definer ele é sempre o dono.)
create or replace function public.chamada_privilegiada()
returns boolean
language sql stable
as $$
  select coalesce(auth.role(), '') = 'service_role' or auth.uid() is null;
$$;

create or replace function public.registrar(p_acao text, p_alvo uuid, p_detalhes jsonb default '{}'::jsonb)
returns void
language sql security definer set search_path = public
as $$
  insert into public.registro_atividades (ator_id, acao, alvo_id, detalhes)
  values (auth.uid(), p_acao, p_alvo, coalesce(p_detalhes, '{}'::jsonb));
$$;
revoke all on function public.registrar(text, uuid, jsonb) from public, anon, authenticated;

-- =====================================================================
-- Criação do perfil a partir do cadastro (auth.users → profiles)
-- Os dados chegam em raw_user_meta_data, enviados pelo formulário.
-- O perfil escolhido só pode ser 'estudante' ou 'professor'.
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  m       jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_perfil public.perfil_usuario;
  v_nasc  date;
begin
  v_perfil := case m->>'perfil' when 'professor' then 'professor'::public.perfil_usuario
                                else 'estudante'::public.perfil_usuario end;
  v_nasc := nullif(m->>'data_nascimento', '')::date;

  if v_nasc is null then
    raise exception 'Data de nascimento obrigatória';
  end if;
  if coalesce(m->>'termos_versao', '') = '' then
    raise exception 'É preciso aceitar os termos de uso e a política de privacidade';
  end if;
  -- Criança (< 12 anos): exige identificação do responsável (LGPD art. 14, §1º)
  if v_nasc > (current_date - interval '12 years') and
     (coalesce(m->>'responsavel_nome', '') = '' or coalesce(m->>'responsavel_email', '') = '') then
    raise exception 'Menores de 12 anos precisam do consentimento de um responsável';
  end if;

  insert into public.profiles (
    id, email, nome_completo, data_nascimento, perfil, instituicao, uf, municipio, municipio_ibge,
    responsavel_nome, responsavel_email, termos_versao, deve_trocar_senha
  ) values (
    new.id,
    new.email,
    trim(coalesce(m->>'nome_completo', '')),
    v_nasc,
    v_perfil,
    nullif(trim(coalesce(m->>'instituicao', '')), ''),
    upper(coalesce(m->>'uf', '')),
    coalesce(m->>'municipio', ''),
    nullif(m->>'municipio_ibge', '')::integer,
    nullif(trim(coalesce(m->>'responsavel_nome', '')), ''),
    nullif(trim(coalesce(m->>'responsavel_email', '')), ''),
    m->>'termos_versao',
    coalesce((m->>'deve_trocar_senha')::boolean, false)
  );

  insert into public.registro_atividades (ator_id, acao, alvo_id, detalhes)
  values (new.id, 'cadastro', new.id, jsonb_build_object('perfil', v_perfil));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- Proteção de colunas sensíveis em profiles
-- Usuário comum NÃO pode mudar: perfil, ativo, email, termos.
-- Só administrador (ou serviço confiável) muda perfil/ativo.
-- =====================================================================
create or replace function public.proteger_profile()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  new.atualizado_em := now();
  new.id := old.id;
  new.criado_em := old.criado_em;
  new.email := old.email;
  new.termos_versao := old.termos_versao;
  new.termos_aceitos_em := old.termos_aceitos_em;

  if public.chamada_privilegiada() then
    null;
  elsif public.is_admin() then
    -- admin não pode rebaixar nem desativar a si mesmo (evita ficar sem administrador)
    if old.id = auth.uid() and (new.perfil <> 'admin' or not new.ativo) then
      raise exception 'Você não pode remover seu próprio acesso de administrador';
    end if;
  else
    new.perfil := old.perfil;
    new.ativo := old.ativo;
    -- a obrigação de trocar a senha só é retirada pela função concluir_troca_senha()
    if old.deve_trocar_senha and not new.deve_trocar_senha
       and coalesce(current_setting('aprovae.troca_senha', true), '') <> 'on' then
      new.deve_trocar_senha := true;
    end if;
  end if;

  if new.perfil is distinct from old.perfil then
    insert into public.registro_atividades (ator_id, acao, alvo_id, detalhes)
    values (auth.uid(), 'perfil_alterado', old.id,
            jsonb_build_object('de', old.perfil, 'para', new.perfil));
  end if;
  if new.ativo is distinct from old.ativo then
    insert into public.registro_atividades (ator_id, acao, alvo_id, detalhes)
    values (auth.uid(), case when new.ativo then 'conta_reativada' else 'conta_desativada' end, old.id, '{}'::jsonb);
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_profile on public.profiles;
create trigger proteger_profile
  before update on public.profiles
  for each row execute function public.proteger_profile();

-- Retira a obrigação de troca de senha (chamada pelo app depois de auth.updateUser)
create or replace function public.concluir_troca_senha()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  perform set_config('aprovae.troca_senha', 'on', true);  -- vale só nesta transação
  update public.profiles set deve_trocar_senha = false where id = auth.uid();
  insert into public.registro_atividades (ator_id, acao, alvo_id) values (auth.uid(), 'senha_trocada', auth.uid());
end;
$$;
grant execute on function public.concluir_troca_senha() to authenticated;

-- Registro de eventos de sessão vindos do app (lista fechada de ações)
create or replace function public.registrar_evento(p_acao text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  if p_acao not in ('login', 'logout', 'senha_redefinida') then
    raise exception 'Ação não permitida';
  end if;
  insert into public.registro_atividades (ator_id, acao, alvo_id) values (auth.uid(), p_acao, auth.uid());
end;
$$;
grant execute on function public.registrar_evento(text) to authenticated;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles            enable row level security;
alter table public.registro_atividades enable row level security;
alter table public.disciplinas         enable row level security;

-- profiles
drop policy if exists "profiles: ler o próprio" on public.profiles;
create policy "profiles: ler o próprio" on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "profiles: admin lê todos" on public.profiles;
create policy "profiles: admin lê todos" on public.profiles
  for select to authenticated using (public.is_admin());

drop policy if exists "profiles: editar o próprio" on public.profiles;
create policy "profiles: editar o próprio" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "profiles: admin edita todos" on public.profiles;
create policy "profiles: admin edita todos" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
-- Sem política de insert/delete: perfis nascem pelo trigger e somem com auth.users.

-- registro_atividades: só administrador lê; ninguém escreve direto
drop policy if exists "registro: admin lê" on public.registro_atividades;
create policy "registro: admin lê" on public.registro_atividades
  for select to authenticated using (public.is_admin());

-- disciplinas: leitura pública; escrita só admin
drop policy if exists "disciplinas: leitura" on public.disciplinas;
create policy "disciplinas: leitura" on public.disciplinas
  for select to anon, authenticated using (true);

drop policy if exists "disciplinas: admin escreve" on public.disciplinas;
create policy "disciplinas: admin escreve" on public.disciplinas
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Privilégios de tabela (RLS decide as linhas)
revoke all on public.profiles, public.registro_atividades, public.disciplinas from anon;
grant select on public.disciplinas to anon;
grant select, update on public.profiles to authenticated;
grant select on public.registro_atividades to authenticated;
grant select, insert, update, delete on public.disciplinas to authenticated;
