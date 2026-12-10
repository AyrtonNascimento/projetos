-- =====================================================================
-- APROVAÊ — Fase 2: conteúdos, matriz do ENEM, questões, resoluções,
-- imagens e importação de PDFs.  Executar DEPOIS da 0001.
-- =====================================================================

-- ---------- Tipos ----------
do $$ begin create type public.dificuldade as enum ('facil', 'media', 'dificil');
exception when duplicate_object then null; end $$;
do $$ begin create type public.origem_questao as enum ('enem_oficial', 'adaptada', 'autoral', 'terceiros');
exception when duplicate_object then null; end $$;
do $$ begin create type public.licenca_questao as enum ('propria', 'publica_oficial', 'terceiros_autorizada', 'terceiros_uso_interno');
exception when duplicate_object then null; end $$;
do $$ begin create type public.status_questao as enum ('rascunho', 'em_revisao', 'aprovada', 'arquivada');
exception when duplicate_object then null; end $$;
do $$ begin create type public.visibilidade_questao as enum ('privada', 'publica');
exception when duplicate_object then null; end $$;

-- ---------- Conteúdos (por disciplina e série) ----------
create table if not exists public.conteudos (
  id            integer generated always as identity primary key,
  disciplina_id smallint not null references public.disciplinas (id) on delete restrict,
  serie         smallint not null check (serie between 1 and 3),
  nome          text not null check (char_length(nome) between 2 and 120),
  ordem         smallint not null default 0,
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  unique (disciplina_id, nome)
);
create index if not exists conteudos_disc_serie_idx on public.conteudos (disciplina_id, serie, ordem);

-- ---------- Matriz de referência ----------
create table if not exists public.competencias (
  id        smallint generated always as identity primary key,
  area      text not null,               -- 'CN', 'MT', 'LC', 'CH'
  numero    smallint not null,
  descricao text not null,
  unique (area, numero)
);

create table if not exists public.habilidades (
  id             smallint generated always as identity primary key,
  area           text not null,
  numero         smallint not null,
  competencia_id smallint not null references public.competencias (id) on delete restrict,
  descricao      text not null,
  unique (area, numero)
);

-- ---------- Importações de PDF ----------
create table if not exists public.importacoes (
  id               uuid primary key default gen_random_uuid(),
  fonte            text not null,          -- ex.: "Simulado Bernoulli 2025 — Vol. 0, Dia 2"
  arquivo_caderno  text not null,
  arquivo_gabarito text,
  total_paginas    smallint not null default 0,
  criado_por       uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em        timestamptz not null default now()
);

-- ---------- Questões ----------
create table if not exists public.questoes (
  id                 uuid primary key default gen_random_uuid(),
  disciplina_id      smallint not null references public.disciplinas (id),
  serie              smallint check (serie between 1 and 3),
  dificuldade        public.dificuldade,
  origem             public.origem_questao not null default 'autoral',
  fonte              text,                 -- banca/obra/simulado + número
  ano_aplicacao      smallint check (ano_aplicacao between 1998 and 2100),
  licenca            public.licenca_questao not null default 'propria',
  contexto           text not null default '',
  enunciado          text not null default '',
  gabarito           char(1) check (gabarito in ('A','B','C','D','E')),
  -- Resolução em cinco partes (a parte 4 são os comentários de cada alternativa)
  res_interpretacao  text not null default '',
  res_fundamentacao  text not null default '',
  res_passo_a_passo  text not null default '',
  res_sintese        text not null default '',
  resolucao_original text not null default '',  -- texto da fonte (só referência interna)
  status             public.status_questao not null default 'rascunho',
  visibilidade       public.visibilidade_questao not null default 'privada',
  autor_id           uuid references auth.users (id) on delete set null default auth.uid(),
  revisado_por       uuid references auth.users (id) on delete set null,
  revisado_em        timestamptz,
  importacao_id      uuid references public.importacoes (id) on delete set null,
  numero_origem      smallint,
  paginas_origem     smallint[] not null default '{}',
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now(),
  check (origem <> 'enem_oficial' or ano_aplicacao is not null)
);
create index if not exists questoes_status_idx on public.questoes (status, visibilidade);
create index if not exists questoes_disc_idx on public.questoes (disciplina_id, serie, dificuldade);
create index if not exists questoes_autor_idx on public.questoes (autor_id);
create index if not exists questoes_importacao_idx on public.questoes (importacao_id, numero_origem);

create table if not exists public.questao_alternativas (
  questao_id uuid not null references public.questoes (id) on delete cascade,
  letra      char(1) not null check (letra in ('A','B','C','D','E')),
  texto      text not null default '',
  comentario text not null default '',   -- análise da alternativa (parte 4 da resolução)
  primary key (questao_id, letra)
);

create table if not exists public.questao_conteudos (
  questao_id  uuid not null references public.questoes (id) on delete cascade,
  conteudo_id integer not null references public.conteudos (id) on delete restrict,
  principal   boolean not null default false,
  primary key (questao_id, conteudo_id)
);
create index if not exists questao_conteudos_cont_idx on public.questao_conteudos (conteudo_id);

create table if not exists public.questao_habilidades (
  questao_id    uuid not null references public.questoes (id) on delete cascade,
  habilidade_id smallint not null references public.habilidades (id) on delete restrict,
  validada      boolean not null default false,
  validada_por  uuid references auth.users (id) on delete set null,
  validada_em   timestamptz,
  primary key (questao_id, habilidade_id)
);
create index if not exists questao_habilidades_hab_idx on public.questao_habilidades (habilidade_id);

create table if not exists public.questao_imagens (
  id         uuid primary key default gen_random_uuid(),
  questao_id uuid not null references public.questoes (id) on delete cascade,
  ordem      smallint not null default 1,
  caminho    text not null,            -- caminho no bucket 'questoes'
  alt        text not null check (char_length(alt) >= 3),   -- texto alternativo obrigatório
  legenda    text not null default '',
  largura    integer,
  altura     integer,
  unique (questao_id, ordem)
);

-- =====================================================================
-- Funções de permissão
-- =====================================================================
create or replace function public.eh_professor_ou_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and ativo and perfil in ('professor', 'instituicao', 'admin'));
$$;

-- Pode ver: admin; autor; ou qualquer usuário logado se a questão está aprovada, pública e com licença que permite uso
create or replace function public.pode_ver_questao(q uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.questoes x
    where x.id = q and (
      x.autor_id = auth.uid()
      or (x.status = 'aprovada' and x.visibilidade = 'publica' and x.licenca <> 'terceiros_uso_interno')
    )
  );
$$;

-- Pode editar: admin; ou o autor (professor) enquanto a questão não estiver aprovada
create or replace function public.pode_editar_questao(q uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.questoes x
    where x.id = q and x.autor_id = auth.uid() and x.status <> 'aprovada' and public.eh_professor_ou_admin()
  );
$$;

-- =====================================================================
-- Gatilhos de integridade
-- =====================================================================
create or replace function public.proteger_questao()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_em := now();
  if tg_op = 'UPDATE' then
    new.criado_em := old.criado_em;
    new.autor_id := old.autor_id;
  end if;
  -- Toda aprovação passa pela porta de qualidade aprovar_questao()
  if new.status = 'aprovada' and (tg_op = 'INSERT' or old.status <> 'aprovada')
     and coalesce(current_setting('aprovae.aprovando', true), '') <> 'on'
     and not public.chamada_privilegiada() then
    raise exception 'Use a ação "Aprovar" (verifica se a questão está completa)';
  end if;
  if public.chamada_privilegiada() or public.is_admin() then
    return new;
  end if;
  -- Não-admin: não aprova, não publica, não muda licença p/ uso público de material de terceiros
  if new.status = 'aprovada' then
    raise exception 'Somente a administração pode aprovar questões';
  end if;
  if new.visibilidade = 'publica' then
    raise exception 'A publicação no banco público depende de aprovação da administração';
  end if;
  new.revisado_por := case when tg_op = 'UPDATE' then old.revisado_por else null end;
  new.revisado_em := case when tg_op = 'UPDATE' then old.revisado_em else null end;
  return new;
end;
$$;
drop trigger if exists proteger_questao on public.questoes;
create trigger proteger_questao before insert or update on public.questoes
  for each row execute function public.proteger_questao();

-- Validação pedagógica da habilidade: só professor/admin marca como validada (e fica registrado quem)
create or replace function public.proteger_validacao_habilidade()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.validada and (tg_op = 'INSERT' or not old.validada) then
    if not (public.chamada_privilegiada() or public.eh_professor_ou_admin()) then
      raise exception 'Somente professores ou administradores validam habilidades';
    end if;
    new.validada_por := auth.uid();
    new.validada_em := now();
  elsif not new.validada then
    new.validada_por := null;
    new.validada_em := null;
  else
    -- continua validada: preserva quem validou e quando (não aceita valores do cliente)
    new.validada_por := old.validada_por;
    new.validada_em := old.validada_em;
  end if;
  return new;
end;
$$;
drop trigger if exists proteger_validacao_habilidade on public.questao_habilidades;
create trigger proteger_validacao_habilidade before insert or update on public.questao_habilidades
  for each row execute function public.proteger_validacao_habilidade();

-- =====================================================================
-- Aprovação (porta de qualidade): só admin, só com a questão completa
-- =====================================================================
create or replace function public.pendencias_questao(q uuid)
returns text[] language plpgsql stable security definer set search_path = public as $$
declare
  x public.questoes;
  p text[] := '{}';
  n int;
begin
  select * into x from public.questoes where id = q;
  if not found then return array['Questão não encontrada']; end if;
  if trim(x.enunciado) = '' then p := array_append(p, 'Enunciado vazio'); end if;
  if x.gabarito is null then p := array_append(p, 'Gabarito não definido'); end if;
  if x.serie is null then p := array_append(p, 'Série de referência não definida'); end if;
  if x.dificuldade is null then p := array_append(p, 'Dificuldade não definida'); end if;
  if coalesce(trim(x.fonte), '') = '' and x.origem <> 'autoral' then p := array_append(p, 'Fonte/origem não informada'); end if;
  select count(*) into n from public.questao_alternativas a where a.questao_id = q and (trim(a.texto) <> '' or exists (
    select 1 from public.questao_imagens i where i.questao_id = q and a.texto like '%img:' || i.ordem || ')%'));
  if n < 5 then p := array_append(p, 'As cinco alternativas precisam estar preenchidas'); end if;
  select count(*) into n from public.questao_alternativas a where a.questao_id = q and trim(a.comentario) <> '';
  if n < 5 then p := array_append(p, 'Faltam comentários de alternativas (resolução, parte 4)'); end if;
  if trim(x.res_interpretacao) = '' then p := array_append(p, 'Resolução: falta a interpretação do enunciado'); end if;
  if trim(x.res_fundamentacao) = '' then p := array_append(p, 'Resolução: falta a fundamentação científica'); end if;
  if trim(x.res_passo_a_passo) = '' then p := array_append(p, 'Resolução: falta o passo a passo'); end if;
  if trim(x.res_sintese) = '' then p := array_append(p, 'Resolução: falta a síntese e dicas'); end if;
  select count(*) into n from public.questao_conteudos where questao_id = q;
  if n = 0 then p := array_append(p, 'Vincule pelo menos um conteúdo'); end if;
  select count(*) into n from public.questao_habilidades where questao_id = q and validada;
  if n = 0 then p := array_append(p, 'Vincule e valide pelo menos uma habilidade'); end if;
  select count(*) into n from public.questao_habilidades where questao_id = q and not validada;
  if n > 0 then p := array_append(p, 'Há habilidades sugeridas ainda não validadas'); end if;
  return p;
end;
$$;
grant execute on function public.pendencias_questao(uuid) to authenticated;

create or replace function public.aprovar_questao(q uuid, publicar boolean default true)
returns void language plpgsql security definer set search_path = public as $$
declare pend text[];
begin
  if not public.is_admin() then raise exception 'Somente a administração aprova questões'; end if;
  pend := public.pendencias_questao(q);
  if array_length(pend, 1) > 0 then
    raise exception 'Questão incompleta: %', array_to_string(pend, '; ');
  end if;
  perform set_config('aprovae.aprovando', 'on', true);
  update public.questoes
     set status = 'aprovada',
         visibilidade = case when publicar then 'publica'::public.visibilidade_questao else visibilidade end,
         revisado_por = auth.uid(), revisado_em = now()
   where id = q;
  insert into public.registro_atividades (ator_id, acao, alvo_id, detalhes)
  values (auth.uid(), 'questao_aprovada', q, jsonb_build_object('publicada', publicar));
end;
$$;
grant execute on function public.aprovar_questao(uuid, boolean) to authenticated;

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.conteudos            enable row level security;
alter table public.competencias         enable row level security;
alter table public.habilidades          enable row level security;
alter table public.importacoes          enable row level security;
alter table public.questoes             enable row level security;
alter table public.questao_alternativas enable row level security;
alter table public.questao_conteudos    enable row level security;
alter table public.questao_habilidades  enable row level security;
alter table public.questao_imagens      enable row level security;

-- Catálogos: leitura para todos; escrita só admin
do $$ declare t text; begin
  foreach t in array array['conteudos', 'competencias', 'habilidades'] loop
    execute format('drop policy if exists "%1$s: leitura" on public.%1$I', t);
    execute format('create policy "%1$s: leitura" on public.%1$I for select to anon, authenticated using (true)', t);
    execute format('drop policy if exists "%1$s: admin escreve" on public.%1$I', t);
    execute format('create policy "%1$s: admin escreve" on public.%1$I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Importações: só admin
drop policy if exists "importacoes: admin" on public.importacoes;
create policy "importacoes: admin" on public.importacoes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Questões
drop policy if exists "questoes: ver" on public.questoes;
create policy "questoes: ver" on public.questoes for select to authenticated
  using (public.is_admin() or autor_id = auth.uid()
         or (status = 'aprovada' and visibilidade = 'publica' and licenca <> 'terceiros_uso_interno'));

drop policy if exists "questoes: criar" on public.questoes;
create policy "questoes: criar" on public.questoes for insert to authenticated
  with check (public.eh_professor_ou_admin() and (autor_id = auth.uid() or public.is_admin()));

drop policy if exists "questoes: editar" on public.questoes;
create policy "questoes: editar" on public.questoes for update to authenticated
  using (public.pode_editar_questao(id)) with check (public.is_admin() or autor_id = auth.uid());

drop policy if exists "questoes: excluir" on public.questoes;
create policy "questoes: excluir" on public.questoes for delete to authenticated
  using (public.is_admin() or (autor_id = auth.uid() and status in ('rascunho', 'em_revisao')));

-- Tabelas filhas seguem a questão
do $$ declare t text; begin
  foreach t in array array['questao_alternativas', 'questao_conteudos', 'questao_habilidades', 'questao_imagens'] loop
    execute format('drop policy if exists "%1$s: ver" on public.%1$I', t);
    execute format('create policy "%1$s: ver" on public.%1$I for select to authenticated using (public.pode_ver_questao(questao_id))', t);
    execute format('drop policy if exists "%1$s: editar" on public.%1$I', t);
    execute format('create policy "%1$s: editar" on public.%1$I for all to authenticated using (public.pode_editar_questao(questao_id)) with check (public.pode_editar_questao(questao_id))', t);
  end loop;
end $$;

grant select on public.conteudos, public.competencias, public.habilidades to anon;
grant select, insert, update, delete on public.conteudos, public.competencias, public.habilidades, public.importacoes,
  public.questoes, public.questao_alternativas, public.questao_conteudos, public.questao_habilidades, public.questao_imagens to authenticated;

-- =====================================================================
-- Storage: imagens das questões e páginas dos PDFs importados (privados)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('questoes', 'questoes', false, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']),
       ('importacoes', 'importacoes', false, 10485760, array['image/png', 'image/jpeg', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- Caminho no bucket 'questoes': <questao_id>/<arquivo>
drop policy if exists "questoes img: ver" on storage.objects;
create policy "questoes img: ver" on storage.objects for select to authenticated
  using (bucket_id = 'questoes' and public.pode_ver_questao(((storage.foldername(name))[1])::uuid));
drop policy if exists "questoes img: gravar" on storage.objects;
create policy "questoes img: gravar" on storage.objects for insert to authenticated
  with check (bucket_id = 'questoes' and public.pode_editar_questao(((storage.foldername(name))[1])::uuid));
drop policy if exists "questoes img: alterar" on storage.objects;
create policy "questoes img: alterar" on storage.objects for update to authenticated
  using (bucket_id = 'questoes' and public.pode_editar_questao(((storage.foldername(name))[1])::uuid));
drop policy if exists "questoes img: apagar" on storage.objects;
create policy "questoes img: apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'questoes' and public.pode_editar_questao(((storage.foldername(name))[1])::uuid));

drop policy if exists "importacoes arq: admin" on storage.objects;
create policy "importacoes arq: admin" on storage.objects for all to authenticated
  using (bucket_id = 'importacoes' and public.is_admin())
  with check (bucket_id = 'importacoes' and public.is_admin());

-- =====================================================================
-- Dados: matriz de Ciências da Natureza (redação oficial INEP)
-- =====================================================================
insert into public.competencias (area, numero, descricao) values
 ('CN', 1, 'Compreender as ciências naturais e as tecnologias a elas associadas como construções humanas, percebendo seus papéis nos processos de produção e no desenvolvimento econômico e social da humanidade.'),
 ('CN', 2, 'Identificar a presença e aplicar as tecnologias associadas às ciências naturais em diferentes contextos.'),
 ('CN', 3, 'Associar intervenções que resultam em degradação ou conservação ambiental a processos produtivos e sociais e a instrumentos ou ações científico-tecnológicos.'),
 ('CN', 4, 'Compreender interações entre organismos e ambiente, em particular aquelas relacionadas à saúde humana, relacionando conhecimentos científicos, aspectos culturais e características individuais.'),
 ('CN', 5, 'Entender métodos e procedimentos próprios das ciências naturais e aplicá-los em diferentes contextos.'),
 ('CN', 6, 'Apropriar-se de conhecimentos da física para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.'),
 ('CN', 7, 'Apropriar-se de conhecimentos da química para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.'),
 ('CN', 8, 'Apropriar-se de conhecimentos da biologia para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.')
on conflict (area, numero) do nothing;

insert into public.habilidades (area, numero, competencia_id, descricao)
select 'CN', h.numero, c.id, h.descricao
from (values
 (1, 1, 'Reconhecer características ou propriedades de fenômenos ondulatórios ou oscilatórios, relacionando-os a seus usos em diferentes contextos.'),
 (2, 1, 'Associar a solução de problemas de comunicação, transporte, saúde ou outro, com o correspondente desenvolvimento científico e tecnológico.'),
 (3, 1, 'Confrontar interpretações científicas com interpretações baseadas no senso comum, ao longo do tempo ou em diferentes culturas.'),
 (4, 1, 'Avaliar propostas de intervenção no ambiente, considerando a qualidade da vida humana ou medidas de conservação, recuperação ou utilização sustentável da biodiversidade.'),
 (5, 2, 'Dimensionar circuitos ou dispositivos elétricos de uso cotidiano.'),
 (6, 2, 'Relacionar informações para compreender manuais de instalação ou utilização de aparelhos, ou sistemas tecnológicos de uso comum.'),
 (7, 2, 'Selecionar testes de controle, parâmetros ou critérios para a comparação de materiais e produtos, tendo em vista a defesa do consumidor, a saúde do trabalhador ou a qualidade de vida.'),
 (8, 3, 'Identificar etapas em processos de obtenção, transformação, utilização ou reciclagem de recursos naturais, energéticos ou matérias-primas, considerando processos biológicos, químicos ou físicos neles envolvidos.'),
 (9, 3, 'Compreender a importância dos ciclos biogeoquímicos ou do fluxo energia para a vida, ou da ação de agentes ou fenômenos que podem causar alterações nesses processos.'),
 (10, 3, 'Analisar perturbações ambientais, identificando fontes, transporte e(ou) destino dos poluentes ou prevendo efeitos em sistemas naturais, produtivos ou sociais.'),
 (11, 3, 'Reconhecer benefícios, limitações e aspectos éticos da biotecnologia, considerando estruturas e processos biológicos envolvidos em produtos biotecnológicos.'),
 (12, 3, 'Avaliar impactos em ambientes naturais decorrentes de atividades sociais ou econômicas, considerando interesses contraditórios.'),
 (13, 4, 'Reconhecer mecanismos de transmissão da vida, prevendo ou explicando a manifestação de características dos seres vivos.'),
 (14, 4, 'Identificar padrões em fenômenos e processos vitais dos organismos, como manutenção do equilíbrio interno, defesa, relações com o ambiente, sexualidade, entre outros.'),
 (15, 4, 'Interpretar modelos e experimentos para explicar fenômenos ou processos biológicos em qualquer nível de organização dos sistemas biológicos.'),
 (16, 4, 'Compreender o papel da evolução na produção de padrões, processos biológicos ou na organização taxonômica dos seres vivos.'),
 (17, 5, 'Relacionar informações apresentadas em diferentes formas de linguagem e representação usadas nas ciências físicas, químicas ou biológicas, como texto discursivo, gráficos, tabelas, relações matemáticas ou linguagem simbólica.'),
 (18, 5, 'Relacionar propriedades físicas, químicas ou biológicas de produtos, sistemas ou procedimentos tecnológicos às finalidades a que se destinam.'),
 (19, 5, 'Avaliar métodos, processos ou procedimentos das ciências naturais que contribuam para diagnosticar ou solucionar problemas de ordem social, econômica ou ambiental.'),
 (20, 6, 'Caracterizar causas ou efeitos dos movimentos de partículas, substâncias, objetos ou corpos celestes.'),
 (21, 6, 'Utilizar leis físicas e (ou) químicas para interpretar processos naturais ou tecnológicos inseridos no contexto da termodinâmica e(ou) do eletromagnetismo.'),
 (22, 6, 'Compreender fenômenos decorrentes da interação entre a radiação e a matéria em suas manifestações em processos naturais ou tecnológicos, ou em suas implicações biológicas, sociais, econômicas ou ambientais.'),
 (23, 6, 'Avaliar possibilidades de geração, uso ou transformação de energia em ambientes específicos, considerando implicações éticas, ambientais, sociais e/ou econômicas.'),
 (24, 7, 'Utilizar códigos e nomenclatura da química para caracterizar materiais, substâncias ou transformações químicas.'),
 (25, 7, 'Caracterizar materiais ou substâncias, identificando etapas, rendimentos ou implicações biológicas, sociais, econômicas ou ambientais de sua obtenção ou produção.'),
 (26, 7, 'Avaliar implicações sociais, ambientais e/ou econômicas na produção ou no consumo de recursos energéticos ou minerais, identificando transformações químicas ou de energia envolvidas nesses processos.'),
 (27, 7, 'Avaliar propostas de intervenção no meio ambiente aplicando conhecimentos químicos, observando riscos ou benefícios.'),
 (28, 8, 'Associar características adaptativas dos organismos com seu modo de vida ou com seus limites de distribuição em diferentes ambientes, em especial em ambientes brasileiros.'),
 (29, 8, 'Interpretar experimentos ou técnicas que utilizam seres vivos, analisando implicações para o ambiente, a saúde, a produção de alimentos, matérias primas ou produtos industriais.'),
 (30, 8, 'Avaliar propostas de alcance individual ou coletivo, identificando aquelas que visam à preservação e a implementação da saúde individual, coletiva ou do ambiente.')
) as h(numero, comp, descricao)
join public.competencias c on c.area = 'CN' and c.numero = h.comp
on conflict (area, numero) do nothing;

-- =====================================================================
-- Dados: conteúdos de Química por série
-- =====================================================================
insert into public.conteudos (disciplina_id, serie, nome, ordem)
select d.id, c.serie, c.nome, c.ordem
from public.disciplinas d,
(values
 (1, 'Introdução à Química', 1), (1, 'Matéria e energia', 2), (1, 'Propriedades da matéria', 3),
 (1, 'Estados físicos e mudanças de estado', 4), (1, 'Substâncias e misturas', 5), (1, 'Separação de misturas', 6),
 (1, 'Modelos atômicos', 7), (1, 'Estrutura atômica', 8), (1, 'Distribuição eletrônica', 9), (1, 'Tabela periódica', 10),
 (1, 'Propriedades periódicas', 11), (1, 'Ligações químicas', 12), (1, 'Geometria molecular', 13), (1, 'Polaridade', 14),
 (1, 'Forças intermoleculares', 15), (1, 'Funções inorgânicas', 16),
 (2, 'Reações químicas', 1), (2, 'Balanceamento', 2), (2, 'Leis ponderais', 3), (2, 'Estequiometria', 4),
 (2, 'Mol e massa molar', 5), (2, 'Soluções', 6), (2, 'Concentração comum', 7), (2, 'Molaridade', 8), (2, 'Diluição', 9),
 (2, 'Mistura de soluções', 10), (2, 'Propriedades coligativas', 11), (2, 'Termoquímica', 12), (2, 'Cinética química', 13),
 (2, 'Equilíbrio químico', 14), (2, 'Equilíbrio iônico', 15), (2, 'pH e pOH', 16),
 (3, 'Eletroquímica', 1), (3, 'Pilhas e baterias', 2), (3, 'Eletrólise', 3), (3, 'Química orgânica', 4),
 (3, 'Cadeias carbônicas', 5), (3, 'Funções orgânicas', 6), (3, 'Nomenclatura', 7), (3, 'Isomeria plana', 8),
 (3, 'Isomeria espacial', 9), (3, 'Reações orgânicas', 10), (3, 'Polímeros', 11), (3, 'Petróleo e combustíveis', 12),
 (3, 'Bioquímica', 13), (3, 'Química ambiental', 14), (3, 'Química industrial', 15), (3, 'Química e sociedade', 16)
) as c(serie, nome, ordem)
where d.slug = 'quimica'
on conflict (disciplina_id, nome) do nothing;
