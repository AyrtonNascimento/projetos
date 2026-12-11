-- ============================================================================
-- NUCLEO LAB — SCHEMA POSTGRESQL + RLS (SUPABASE)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. TIPOS ENUMERADOS
do $$ begin
  create type public.user_role as enum ('student', 'teacher', 'admin');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.question_type as enum (
    'multiple_choice',
    'true_false',
    'association',
    'ordering',
    'essay',
    'graph_interpretation',
    'enem_contextualized'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.difficulty_level as enum ('basic', 'intermediate', 'advanced');
exception when duplicate_object then null;
end $$;

-- 2. PERFIS E PREFERÊNCIAS DE ACESSIBILIDADE (LGPD)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.user_role not null default 'student',
  avatar_url text,
  school_name text,
  grade_level text default 'Ensino Médio',
  lgpd_consent_at timestamptz not null default now(),
  -- Preferências funcionais de acessibilidade (uso exclusivo para adaptar UX)
  accessibility_prefs jsonb not null default '{
    "visual": {"high_contrast": false, "font_scale": 1.0, "colorblind_safe": false, "screen_reader_hints": false},
    "auditory": {"captions": true, "libras_widget": false, "visual_alerts": true},
    "motor": {"disable_timers": false, "large_targets": false, "keyboard_only_hints": false},
    "neuro": {"reduced_motion": false, "simple_language": false, "dyslexia_font": false, "tts_enabled": false}
  }'::jsonb,
  xp_total integer not null default 0 check (xp_total >= 0),
  level_current integer not null default 1 check (level_current >= 1),
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.access_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  accessed_at timestamptz not null default now(),
  device_summary text,
  route_path text
);

-- 3. TURMAS E MATRÍCULAS
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  invite_code text unique not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.class_enrollments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  unique (class_id, student_id)
);

-- 4. TRILHAS PEDAGÓGICAS, MÓDULOS E SIMULADORES
create table if not exists public.learning_tracks (
  id uuid primary key default gen_random_uuid(),
  order_index integer not null unique,
  slug text not null unique,
  title text not null,
  summary text not null,
  bncc_codes text[] not null default '{}',
  enem_axes text[] not null default '{}',
  brazil_context text,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references public.learning_tracks(id) on delete cascade,
  order_index integer not null,
  title text not null,
  objectives text[] not null default '{}',
  contextual_intro text not null,
  conceptual_explanation text not null,
  simple_language_summary text,
  solved_examples jsonb not null default '[]'::jsonb,
  problem_situations jsonb not null default '[]'::jsonb,
  references_list text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (track_id, order_index)
);

create table if not exists public.simulators (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null, -- 'fusion', 'fission', 'radioactivity', 'power_plant', 'xr'
  description text not null,
  scientific_notes text not null,
  supports_ar boolean not null default false,
  supports_vr boolean not null default false,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.module_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete cascade,
  completed boolean not null default false,
  completion_percent integer not null default 0 check (completion_percent between 0 and 100),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (student_id, module_id)
);

-- 5. BANCO DE QUESTÕES E AVALIAÇÕES
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  track_id uuid references public.learning_tracks(id) on delete set null,
  question_type public.question_type not null,
  difficulty public.difficulty_level not null default 'intermediate',
  topic text not null,
  competency_code text,
  skill_code text,
  prompt text not null,
  media_url text,
  chart_config jsonb,
  correct_answer_payload jsonb not null,
  pedagogical_justification text not null,
  distractors_explanation jsonb not null default '{}'::jsonb,
  xp_reward integer not null default 25,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  option_key text not null,
  option_text text not null,
  is_correct boolean not null default false,
  order_index integer not null default 1
);

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  created_by uuid not null references public.profiles(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  time_limit_minutes integer check (time_limit_minutes is null or time_limit_minutes > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.assessment_questions (
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  order_index integer not null,
  points numeric(5,2) not null default 1.00,
  primary key (assessment_id, question_id)
);

create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score numeric(6,2),
  max_score numeric(6,2),
  status text not null default 'in_progress' -- 'in_progress', 'submitted', 'graded'
);

create table if not exists public.student_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.assessment_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  answer_payload jsonb not null,
  is_correct boolean,
  points_earned numeric(5,2) not null default 0,
  answered_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

-- 6. GAMIFICAÇÃO, DESAFIOS E LOGS ADMINISTRATIVOS
create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  badge_name text not null,
  xp_bonus integer not null default 100,
  criteria jsonb not null default '{}'::jsonb
);

create table if not exists public.user_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  unlocked_at timestamptz,
  unique (user_id, challenge_id)
);

create table if not exists public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_type text not null, -- 'module', 'question', 'simulator', 'challenge'
  source_id uuid,
  xp_amount integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 7. FUNÇÃO AUXILIAR DE PAPEL E GATILHO DE NOVO USUÁRIO
create or replace function public.get_my_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role public.user_role;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'student');
  -- Evita auto-elevação para 'admin' no cadastro público
  if requested_role = 'teacher' then
    safe_role := 'teacher';
  else
    safe_role := 'student';
  end if;

  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    safe_role
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 8. ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.access_history enable row level security;
alter table public.classes enable row level security;
alter table public.class_enrollments enable row level security;
alter table public.learning_tracks enable row level security;
alter table public.modules enable row level security;
alter table public.simulators enable row level security;
alter table public.module_progress enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.assessments enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.student_answers enable row level security;
alter table public.challenges enable row level security;
alter table public.user_challenges enable row level security;
alter table public.xp_events enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles: próprio usuário, professores das turmas do aluno, ou admin
create policy "profiles_select" on public.profiles
  for select using (
    auth.uid() = id
    or public.get_my_role() = 'admin'
    or (
      public.get_my_role() = 'teacher'
      and exists (
        select 1 from public.class_enrollments ce
        join public.classes c on c.id = ce.class_id
        where ce.student_id = profiles.id and c.teacher_id = auth.uid()
      )
    )
  );

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id or public.get_my_role() = 'admin')
  with check (auth.uid() = id or public.get_my_role() = 'admin');

-- Histórico de acesso: próprio usuário ou admin
create policy "access_history_own" on public.access_history
  for all using (auth.uid() = user_id or public.get_my_role() = 'admin')
  with check (auth.uid() = user_id or public.get_my_role() = 'admin');

-- Conteúdos publicados: leitura pública autenticada; escrita para teacher/admin
create policy "tracks_read" on public.learning_tracks
  for select using (is_published = true or public.get_my_role() in ('teacher', 'admin'));
create policy "tracks_write" on public.learning_tracks
  for all using (public.get_my_role() = 'admin')
  with check (public.get_my_role() = 'admin');

create policy "modules_read" on public.modules
  for select using (auth.uid() is not null);
create policy "modules_write" on public.modules
  for all using (public.get_my_role() in ('teacher', 'admin'))
  with check (public.get_my_role() in ('teacher', 'admin'));

create policy "simulators_read" on public.simulators
  for select using (is_enabled = true or public.get_my_role() = 'admin');
create policy "simulators_write" on public.simulators
  for all using (public.get_my_role() = 'admin')
  with check (public.get_my_role() = 'admin');

-- Progresso do estudante
create policy "progress_student_own" on public.module_progress
  for all using (auth.uid() = student_id or public.get_my_role() = 'admin')
  with check (auth.uid() = student_id or public.get_my_role() = 'admin');

create policy "progress_teacher_view" on public.module_progress
  for select using (
    public.get_my_role() = 'teacher'
    and exists (
      select 1 from public.class_enrollments ce
      join public.classes c on c.id = ce.class_id
      where ce.student_id = module_progress.student_id and c.teacher_id = auth.uid()
    )
  );

-- Turmas e matrículas
create policy "classes_manage" on public.classes
  for all using (teacher_id = auth.uid() or public.get_my_role() = 'admin')
  with check (teacher_id = auth.uid() or public.get_my_role() = 'admin');

create policy "classes_student_read" on public.classes
  for select using (
    is_active = true and exists (
      select 1 from public.class_enrollments ce
      where ce.class_id = classes.id and ce.student_id = auth.uid()
    )
  );

create policy "enrollments_access" on public.class_enrollments
  for all using (
    student_id = auth.uid()
    or public.get_my_role() = 'admin'
    or exists (select 1 from public.classes c where c.id = class_enrollments.class_id and c.teacher_id = auth.uid())
  )
  with check (
    student_id = auth.uid()
    or public.get_my_role() = 'admin'
    or exists (select 1 from public.classes c where c.id = class_enrollments.class_id and c.teacher_id = auth.uid())
  );

-- Questões e avaliações
create policy "questions_read" on public.questions
  for select using (is_published = true or author_id = auth.uid() or public.get_my_role() in ('teacher', 'admin'));
create policy "questions_write" on public.questions
  for all using (public.get_my_role() in ('teacher', 'admin'))
  with check (public.get_my_role() in ('teacher', 'admin'));

create policy "options_read" on public.question_options
  for select using (auth.uid() is not null);
create policy "options_write" on public.question_options
  for all using (public.get_my_role() in ('teacher', 'admin'))
  with check (public.get_my_role() in ('teacher', 'admin'));

create policy "assessments_read" on public.assessments
  for select using (is_active = true or created_by = auth.uid() or public.get_my_role() = 'admin');
create policy "assessments_write" on public.assessments
  for all using (created_by = auth.uid() or public.get_my_role() = 'admin')
  with check (created_by = auth.uid() or public.get_my_role() = 'admin');

create policy "assessment_questions_read" on public.assessment_questions
  for select using (auth.uid() is not null);
create policy "assessment_questions_write" on public.assessment_questions
  for all using (
    public.get_my_role() = 'admin'
    or exists (select 1 from public.assessments a where a.id = assessment_questions.assessment_id and a.created_by = auth.uid())
  );

create policy "attempts_own_or_teacher" on public.assessment_attempts
  for all using (
    student_id = auth.uid()
    or public.get_my_role() = 'admin'
    or exists (
      select 1 from public.assessments a
      join public.classes c on c.id = a.class_id
      where a.id = assessment_attempts.assessment_id and c.teacher_id = auth.uid()
    )
  )
  with check (student_id = auth.uid() or public.get_my_role() = 'admin');

create policy "answers_own_or_teacher" on public.student_answers
  for all using (
    public.get_my_role() = 'admin'
    or exists (
      select 1 from public.assessment_attempts att
      where att.id = student_answers.attempt_id and att.student_id = auth.uid()
    )
    or exists (
      select 1 from public.assessment_attempts att
      join public.assessments a on a.id = att.assessment_id
      join public.classes c on c.id = a.class_id
      where att.id = student_answers.attempt_id and c.teacher_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.assessment_attempts att
      where att.id = student_answers.attempt_id and att.student_id = auth.uid()
    )
  );

-- Gamificação e auditoria
create policy "challenges_read" on public.challenges for select using (auth.uid() is not null);
create policy "challenges_admin" on public.challenges for all using (public.get_my_role() = 'admin');

create policy "user_challenges_own" on public.user_challenges
  for all using (user_id = auth.uid() or public.get_my_role() = 'admin')
  with check (user_id = auth.uid() or public.get_my_role() = 'admin');

create policy "xp_events_own" on public.xp_events
  for select using (user_id = auth.uid() or public.get_my_role() = 'admin');

create policy "audit_logs_admin_only" on public.audit_logs
  for select using (public.get_my_role() = 'admin');