-- =====================================================================
-- APROVAÊ — Fase 3: ambiente do estudante
-- Respostas, metas semanais, histórico, indicadores e listas em PDF.
-- Executar depois de 0001 e 0002. Pode ser reexecutada.
--
-- Princípio: o estudante NÃO lê as tabelas de questões diretamente (elas
-- têm gabarito e resolução). Ele usa as funções estudo_* abaixo, que só
-- revelam gabarito e resolução depois que ele responde, e o acerto é
-- calculado no servidor.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Quem lê o quê
-- ---------------------------------------------------------------------

-- Questão liberada para estudo: aprovada, pública e com licença que permite uso com estudantes
create or replace function public.questao_publicada(q uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.questoes x
    where x.id = q and x.status = 'aprovada' and x.visibilidade = 'publica' and x.licenca <> 'terceiros_uso_interno'
  );
$$;

-- Leitura direta (com gabarito e resolução): admin, autor, ou professor/instituição em questão publicada
create or replace function public.pode_ver_questao(q uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.questoes x
    where x.id = q and (
      x.autor_id = auth.uid()
      or (public.eh_professor_ou_admin() and x.status = 'aprovada' and x.visibilidade = 'publica' and x.licenca <> 'terceiros_uso_interno')
    )
  );
$$;

drop policy if exists "questoes: ver" on public.questoes;
create policy "questoes: ver" on public.questoes for select to authenticated
  using (public.is_admin() or autor_id = auth.uid()
         or (public.eh_professor_ou_admin() and status = 'aprovada' and visibilidade = 'publica' and licenca <> 'terceiros_uso_interno'));

-- Imagens: quem pode ver a questão inteira, ou qualquer usuário logado se ela está liberada para estudo
drop policy if exists "questoes img: ver" on storage.objects;
create policy "questoes img: ver" on storage.objects for select to authenticated
  using (bucket_id = 'questoes' and (
    public.pode_ver_questao(((storage.foldername(name))[1])::uuid)
    or public.questao_publicada(((storage.foldername(name))[1])::uuid)
  ));

create or replace function public.exigir_usuario_ativo()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from public.profiles where id = auth.uid() and ativo) then
    raise exception 'Sessão inválida ou conta desativada' using errcode = '42501';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Tabelas
-- ---------------------------------------------------------------------
create table if not exists public.respostas (
  id             bigint generated always as identity primary key,
  estudante_id   uuid not null references public.profiles (id) on delete cascade,
  questao_id     uuid not null references public.questoes (id) on delete cascade,
  alternativa    char(1) not null check (alternativa in ('A','B','C','D','E')),
  correta        boolean not null,
  tempo_segundos integer not null default 0 check (tempo_segundos between 0 and 1800),
  criado_em      timestamptz not null default now()
);
create index if not exists respostas_estudante_data on public.respostas (estudante_id, criado_em desc);
create index if not exists respostas_estudante_questao on public.respostas (estudante_id, questao_id);
create index if not exists respostas_questao on public.respostas (questao_id);

create table if not exists public.metas_estudo (
  estudante_id    uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  questoes_semana smallint not null check (questoes_semana between 1 and 500),
  minutos_semana  smallint check (minutos_semana between 10 and 3000),
  atualizado_em   timestamptz not null default now()
);

create table if not exists public.listas (
  id        uuid primary key default gen_random_uuid(),
  autor_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  titulo    text not null check (char_length(titulo) between 3 and 120),
  filtros   jsonb not null default '{}',
  questoes  uuid[] not null check (cardinality(questoes) between 1 and 60),
  criado_em timestamptz not null default now()
);
create index if not exists listas_autor on public.listas (autor_id, criado_em desc);

alter table public.respostas enable row level security;
alter table public.metas_estudo enable row level security;
alter table public.listas enable row level security;

-- respostas: cada um lê e apaga as próprias; só se grava por responder_questao()
drop policy if exists "respostas: ler" on public.respostas;
create policy "respostas: ler" on public.respostas for select to authenticated
  using (estudante_id = auth.uid() or public.is_admin());
drop policy if exists "respostas: apagar" on public.respostas;
create policy "respostas: apagar" on public.respostas for delete to authenticated
  using (estudante_id = auth.uid());

drop policy if exists "metas: dono" on public.metas_estudo;
create policy "metas: dono" on public.metas_estudo for all to authenticated
  using (estudante_id = auth.uid()) with check (estudante_id = auth.uid());

-- listas: o dono lê, renomeia e apaga; criação só por montar_lista()
drop policy if exists "listas: ler" on public.listas;
create policy "listas: ler" on public.listas for select to authenticated
  using (autor_id = auth.uid() or public.is_admin());
drop policy if exists "listas: apagar" on public.listas;
create policy "listas: apagar" on public.listas for delete to authenticated
  using (autor_id = auth.uid());

grant select, delete on public.respostas to authenticated;
grant select, insert, update, delete on public.metas_estudo to authenticated;
grant select, delete on public.listas to authenticated;

-- ---------------------------------------------------------------------
-- 3. Montagem do JSON de uma questão (uso interno das funções abaixo)
-- ---------------------------------------------------------------------

-- Sem gabarito, sem resolução, sem texto original da fonte
create or replace function public.questao_json_estudo(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', q.id, 'disciplina_id', q.disciplina_id, 'serie', q.serie, 'dificuldade', q.dificuldade,
    'origem', q.origem, 'fonte', q.fonte, 'ano_aplicacao', q.ano_aplicacao,
    'contexto', q.contexto, 'enunciado', q.enunciado,
    'alternativas', coalesce((select jsonb_agg(jsonb_build_object('letra', a.letra, 'texto', a.texto) order by a.letra)
                              from public.questao_alternativas a where a.questao_id = q.id), '[]'),
    'imagens', coalesce((select jsonb_agg(jsonb_build_object('ordem', i.ordem, 'caminho', i.caminho, 'alt', i.alt, 'legenda', i.legenda) order by i.ordem)
                         from public.questao_imagens i where i.questao_id = q.id), '[]'),
    'conteudos', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'nome', c.nome, 'principal', qc.principal) order by qc.principal desc, c.nome)
                           from public.questao_conteudos qc join public.conteudos c on c.id = qc.conteudo_id where qc.questao_id = q.id), '[]'),
    'habilidades', coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'numero', h.numero, 'competencia', k.numero, 'descricao', h.descricao) order by h.numero)
                             from public.questao_habilidades qh join public.habilidades h on h.id = qh.habilidade_id
                             join public.competencias k on k.id = h.competencia_id
                             where qh.questao_id = q.id and qh.validada), '[]')
  )
  from public.questoes q where q.id = p_id;
$$;

create or replace function public.questao_json_resolucao(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'gabarito', q.gabarito,
    'interpretacao', q.res_interpretacao, 'fundamentacao', q.res_fundamentacao,
    'passo_a_passo', q.res_passo_a_passo, 'sintese', q.res_sintese,
    'comentarios', coalesce((select jsonb_agg(jsonb_build_object('letra', a.letra, 'comentario', a.comentario) order by a.letra)
                             from public.questao_alternativas a where a.questao_id = q.id), '[]')
  )
  from public.questoes q where q.id = p_id;
$$;

-- Estas duas não verificam permissão: ninguém de fora chama
revoke execute on function public.questao_json_estudo(uuid) from public, anon, authenticated;
revoke execute on function public.questao_json_resolucao(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Filtros do banco (só questões liberadas para estudo)
--    p = {disciplina, serie, conteudo, competencia, habilidade, dificuldade,
--         origem, busca, situacao: todas|nao_resolvidas|resolvidas|erradas|acertadas}
--    "erradas"/"acertadas" olham a ÚLTIMA resposta do estudante à questão.
-- ---------------------------------------------------------------------
create or replace function public.estudo_filtrar(p jsonb)
returns setof uuid language sql stable security definer set search_path = public as $$
  select q.id from public.questoes q
  left join lateral (
    select r.correta from public.respostas r
    where r.questao_id = q.id and r.estudante_id = auth.uid()
    order by r.criado_em desc, r.id desc limit 1
  ) ultima on true
  where q.status = 'aprovada' and q.visibilidade = 'publica' and q.licenca <> 'terceiros_uso_interno'
    and (nullif(p->>'disciplina', '') is null or q.disciplina_id = (p->>'disciplina')::int)
    and (nullif(p->>'serie', '') is null or q.serie = (p->>'serie')::int)
    and (nullif(p->>'dificuldade', '') is null or q.dificuldade::text = p->>'dificuldade')
    and (nullif(p->>'origem', '') is null or q.origem::text = p->>'origem')
    and (nullif(p->>'conteudo', '') is null or exists (
          select 1 from public.questao_conteudos c where c.questao_id = q.id and c.conteudo_id = (p->>'conteudo')::int))
    and (nullif(p->>'habilidade', '') is null or exists (
          select 1 from public.questao_habilidades h where h.questao_id = q.id and h.validada and h.habilidade_id = (p->>'habilidade')::int))
    and (nullif(p->>'competencia', '') is null or exists (
          select 1 from public.questao_habilidades h join public.habilidades hb on hb.id = h.habilidade_id
          where h.questao_id = q.id and h.validada and hb.competencia_id = (p->>'competencia')::int))
    and (coalesce(p->>'busca', '') = '' or (q.contexto || ' ' || q.enunciado) ilike
          '%' || replace(replace(replace(p->>'busca', '\', '\\'), '%', '\%'), '_', '\_') || '%')
    and case coalesce(nullif(p->>'situacao', ''), 'todas')
          when 'nao_resolvidas' then ultima.correta is null
          when 'resolvidas' then ultima.correta is not null
          when 'erradas' then ultima.correta is false
          when 'acertadas' then ultima.correta is true
          else true
        end;
$$;
revoke execute on function public.estudo_filtrar(jsonb) from public, anon, authenticated;

-- Lista paginada: {total, itens:[...]}
create or replace function public.estudo_buscar(p jsonb)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_lim int := least(greatest(coalesce((p->>'limite')::int, 20), 1), 50);
  v_off int := greatest(coalesce((p->>'deslocamento')::int, 0), 0);
  v_total int;
  v_itens jsonb;
begin
  perform public.exigir_usuario_ativo();
  select count(*) into v_total from public.estudo_filtrar(p);
  select coalesce(jsonb_agg(x.j order by x.criado_em desc, x.id), '[]') into v_itens from (
    select q.id, q.criado_em, jsonb_build_object(
      'id', q.id, 'serie', q.serie, 'dificuldade', q.dificuldade, 'origem', q.origem,
      'fonte', q.fonte, 'ano_aplicacao', q.ano_aplicacao, 'enunciado', q.enunciado,
      'conteudo', (select c.nome from public.questao_conteudos qc join public.conteudos c on c.id = qc.conteudo_id
                   where qc.questao_id = q.id order by qc.principal desc, c.nome limit 1),
      'habilidades', coalesce((select jsonb_agg(h.numero order by h.numero) from public.questao_habilidades qh
                               join public.habilidades h on h.id = qh.habilidade_id where qh.questao_id = q.id and qh.validada), '[]'),
      'ultima', (select jsonb_build_object('correta', r.correta, 'criado_em', r.criado_em) from public.respostas r
                 where r.questao_id = q.id and r.estudante_id = auth.uid() order by r.criado_em desc, r.id desc limit 1)
    ) j
    from public.estudo_filtrar(p) f(id) join public.questoes q on q.id = f.id
    order by q.criado_em desc, q.id
    limit v_lim offset v_off
  ) x;
  return jsonb_build_object('total', v_total, 'itens', v_itens);
end;
$$;

-- Ids para uma sessão de prática (ordem aleatória, até 100)
create or replace function public.estudo_sessao(p jsonb, p_quantidade int default 20)
returns uuid[] language plpgsql volatile security definer set search_path = public as $$
begin
  perform public.exigir_usuario_ativo();
  return coalesce(array(
    select f.id from public.estudo_filtrar(p) f(id) order by random()
    limit least(greatest(coalesce(p_quantidade, 20), 1), 100)
  ), '{}');
end;
$$;

-- Uma questão para responder (sem gabarito) + tentativas anteriores do estudante
create or replace function public.estudo_questao(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.exigir_usuario_ativo();
  if not (public.questao_publicada(p_id) or public.pode_ver_questao(p_id)) then
    raise exception 'Questão indisponível' using errcode = 'P0002';
  end if;
  return public.questao_json_estudo(p_id) || jsonb_build_object(
    'tentativas', coalesce((select jsonb_agg(jsonb_build_object('alternativa', r.alternativa, 'correta', r.correta, 'criado_em', r.criado_em)
                                             order by r.criado_em desc, r.id desc)
                            from public.respostas r where r.questao_id = p_id and r.estudante_id = auth.uid()), '[]')
  );
end;
$$;

-- Gabarito e resolução: só depois de responder (ou para quem pode ver a questão inteira)
create or replace function public.estudo_resolucao(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.exigir_usuario_ativo();
  if not (public.pode_ver_questao(p_id)
          or (public.questao_publicada(p_id)
              and exists (select 1 from public.respostas r where r.questao_id = p_id and r.estudante_id = auth.uid()))) then
    raise exception 'Responda a questão para ver a resolução' using errcode = '42501';
  end if;
  return public.questao_json_resolucao(p_id);
end;
$$;

-- Registra a resposta; o acerto é calculado aqui, nunca no navegador
create or replace function public.responder_questao(p_questao uuid, p_alternativa text, p_tempo integer default 0)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_gab char(1);
  v_alt char(1) := upper(trim(coalesce(p_alternativa, '')));
  v_correta boolean;
begin
  perform public.exigir_usuario_ativo();
  if not public.questao_publicada(p_questao) then
    raise exception 'Questão indisponível' using errcode = 'P0002';
  end if;
  if v_alt not in ('A','B','C','D','E') then
    raise exception 'Alternativa inválida' using errcode = '22023';
  end if;
  select gabarito into v_gab from public.questoes where id = p_questao;
  if v_gab is null then
    raise exception 'Questão sem gabarito' using errcode = 'P0002';
  end if;
  v_correta := v_alt = v_gab;
  insert into public.respostas (estudante_id, questao_id, alternativa, correta, tempo_segundos)
  values (auth.uid(), p_questao, v_alt, v_correta, least(greatest(coalesce(p_tempo, 0), 0), 1800));
  return jsonb_build_object('correta', v_correta, 'alternativa', v_alt) || public.questao_json_resolucao(p_questao);
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Indicadores do estudante
-- ---------------------------------------------------------------------
create or replace function public.meu_desempenho(p_fuso text default 'America/Sao_Paulo')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_tz text := case when exists (select 1 from pg_timezone_names where name = p_fuso) then p_fuso else 'America/Sao_Paulo' end;
  v_uid uuid := auth.uid();
  v_hoje date;
  v_semana date;
  v_seq int := 0;
begin
  perform public.exigir_usuario_ativo();
  v_hoje := (now() at time zone v_tz)::date;
  v_semana := date_trunc('week', v_hoje)::date;

  -- sequência de dias seguidos com respostas, terminando hoje ou ontem
  with dias as (
    select distinct (criado_em at time zone v_tz)::date as dia from public.respostas where estudante_id = v_uid
  ), grupos as (
    select dia, dia - (row_number() over (order by dia))::int as g from dias
  )
  select count(*) into v_seq from grupos
  where g = (select g from grupos order by dia desc limit 1)
    and (select max(dia) from dias) >= v_hoje - 1;

  return jsonb_build_object(
    'hoje', v_hoje,
    'total', (select count(*) from public.respostas where estudante_id = v_uid),
    'acertos', (select count(*) from public.respostas where estudante_id = v_uid and correta),
    'tempo_segundos', (select coalesce(sum(tempo_segundos), 0) from public.respostas where estudante_id = v_uid),
    'questoes_distintas', (select count(distinct questao_id) from public.respostas where estudante_id = v_uid),
    'sequencia_dias', coalesce(v_seq, 0),
    'semana_atual', (select jsonb_build_object('total', count(*), 'acertos', count(*) filter (where correta),
                                               'tempo_segundos', coalesce(sum(tempo_segundos), 0))
                     from public.respostas where estudante_id = v_uid and (criado_em at time zone v_tz)::date >= v_semana),
    'meta', (select jsonb_build_object('questoes_semana', m.questoes_semana, 'minutos_semana', m.minutos_semana)
             from public.metas_estudo m where m.estudante_id = v_uid),
    'semanas', (select jsonb_agg(jsonb_build_object('inicio', s.d::date, 'total', coalesce(x.t, 0), 'acertos', coalesce(x.a, 0),
                                                    'tempo_segundos', coalesce(x.tp, 0)) order by s.d)
                from generate_series(v_semana - 77, v_semana, interval '7 days') s(d)
                left join (select date_trunc('week', (criado_em at time zone v_tz))::date w, count(*) t,
                                  count(*) filter (where correta) a, sum(tempo_segundos) tp
                           from public.respostas where estudante_id = v_uid group by 1) x on x.w = s.d::date),
    'meses', (select jsonb_agg(jsonb_build_object('inicio', s.d::date, 'total', coalesce(x.t, 0), 'acertos', coalesce(x.a, 0),
                                                  'tempo_segundos', coalesce(x.tp, 0)) order by s.d)
              from generate_series(date_trunc('month', v_hoje) - interval '11 months', date_trunc('month', v_hoje), interval '1 month') s(d)
              left join (select date_trunc('month', (criado_em at time zone v_tz))::date m, count(*) t,
                                count(*) filter (where correta) a, sum(tempo_segundos) tp
                         from public.respostas where estudante_id = v_uid group by 1) x on x.m = s.d::date),
    'por_serie', coalesce((select jsonb_agg(jsonb_build_object('serie', z.serie, 'total', z.t, 'acertos', z.a) order by z.serie)
                           from (select q.serie, count(*) t, count(*) filter (where r.correta) a
                                 from public.respostas r join public.questoes q on q.id = r.questao_id
                                 where r.estudante_id = v_uid and q.serie is not null group by q.serie) z), '[]'),
    'por_conteudo', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'nome', z.nome, 'serie', z.serie, 'total', z.t, 'acertos', z.a,
                                                                  'questoes', z.qd) order by z.serie, z.ordem)
                              from (select c.id, c.nome, c.serie, c.ordem, count(*) t, count(*) filter (where r.correta) a,
                                           count(distinct r.questao_id) qd
                                    from public.respostas r join public.questao_conteudos qc on qc.questao_id = r.questao_id
                                    join public.conteudos c on c.id = qc.conteudo_id
                                    where r.estudante_id = v_uid group by c.id) z), '[]'),
    'por_competencia', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'numero', z.numero, 'total', z.t, 'acertos', z.a) order by z.numero)
                                 from (select k.id, k.numero, count(distinct r.id) t, count(distinct r.id) filter (where r.correta) a
                                       from public.respostas r join public.questao_habilidades qh on qh.questao_id = r.questao_id and qh.validada
                                       join public.habilidades h on h.id = qh.habilidade_id join public.competencias k on k.id = h.competencia_id
                                       where r.estudante_id = v_uid group by k.id) z), '[]'),
    'por_habilidade', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'numero', z.numero, 'total', z.t, 'acertos', z.a) order by z.numero)
                                from (select h.id, h.numero, count(*) t, count(*) filter (where r.correta) a
                                      from public.respostas r join public.questao_habilidades qh on qh.questao_id = r.questao_id and qh.validada
                                      join public.habilidades h on h.id = qh.habilidade_id
                                      where r.estudante_id = v_uid group by h.id) z), '[]'),
    'recentes', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'questao_id', z.questao_id, 'correta', z.correta,
                                                              'criado_em', z.criado_em, 'conteudo', z.conteudo) order by z.criado_em desc, z.id desc)
                          from (select r.id, r.questao_id, r.correta, r.criado_em,
                                       (select c.nome from public.questao_conteudos qc join public.conteudos c on c.id = qc.conteudo_id
                                        where qc.questao_id = r.questao_id order by qc.principal desc, c.nome limit 1) conteudo
                                from public.respostas r where r.estudante_id = v_uid
                                order by r.criado_em desc, r.id desc limit 8) z), '[]')
  );
end;
$$;

-- Quantas questões liberadas existem por série/conteúdo/competência/habilidade e quantas o estudante já resolveu
create or replace function public.mapa_estudo()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.exigir_usuario_ativo();
  return (
    with pub as (
      select q.id, q.serie,
             exists (select 1 from public.respostas r where r.questao_id = q.id and r.estudante_id = auth.uid()) as feita
      from public.questoes q
      where q.status = 'aprovada' and q.visibilidade = 'publica' and q.licenca <> 'terceiros_uso_interno'
    )
    select jsonb_build_object(
      'total', (select count(*) from pub),
      'resolvidas', (select count(*) from pub where feita),
      'series', coalesce((select jsonb_agg(jsonb_build_object('id', serie, 'disponiveis', n, 'resolvidas', f) order by serie)
                          from (select serie, count(*) n, count(*) filter (where feita) f from pub where serie is not null group by serie) z), '[]'),
      'conteudos', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'disponiveis', n, 'resolvidas', f))
                             from (select qc.conteudo_id id, count(*) n, count(*) filter (where pub.feita) f
                                   from pub join public.questao_conteudos qc on qc.questao_id = pub.id group by qc.conteudo_id) z), '[]'),
      'competencias', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'disponiveis', n, 'resolvidas', f))
                                from (select h.competencia_id id, count(distinct pub.id) n, count(distinct pub.id) filter (where pub.feita) f
                                      from pub join public.questao_habilidades qh on qh.questao_id = pub.id and qh.validada
                                      join public.habilidades h on h.id = qh.habilidade_id group by h.competencia_id) z), '[]'),
      'habilidades', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'disponiveis', n, 'resolvidas', f))
                               from (select qh.habilidade_id id, count(*) n, count(*) filter (where pub.feita) f
                                     from pub join public.questao_habilidades qh on qh.questao_id = pub.id and qh.validada
                                     group by qh.habilidade_id) z), '[]')
    )
  );
end;
$$;

-- Histórico paginado: p = {resultado: todas|acertos|erros, limite, deslocamento}
create or replace function public.meu_historico(p jsonb)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_lim int := least(greatest(coalesce((p->>'limite')::int, 20), 1), 100);
  v_off int := greatest(coalesce((p->>'deslocamento')::int, 0), 0);
  v_res text := coalesce(p->>'resultado', 'todas');
begin
  perform public.exigir_usuario_ativo();
  return jsonb_build_object(
    'total', (select count(*) from public.respostas r where r.estudante_id = auth.uid()
              and (v_res = 'todas' or r.correta = (v_res = 'acertos'))),
    'itens', coalesce((select jsonb_agg(z.j order by z.criado_em desc, z.id desc) from (
      select r.id, r.criado_em, jsonb_build_object(
        'id', r.id, 'questao_id', r.questao_id, 'alternativa', r.alternativa, 'correta', r.correta,
        'tempo_segundos', r.tempo_segundos, 'criado_em', r.criado_em,
        'disponivel', public.questao_publicada(r.questao_id),
        'enunciado', case when public.questao_publicada(r.questao_id) then q.enunciado else null end,
        'conteudo', (select c.nome from public.questao_conteudos qc join public.conteudos c on c.id = qc.conteudo_id
                     where qc.questao_id = r.questao_id order by qc.principal desc, c.nome limit 1)
      ) j
      from public.respostas r join public.questoes q on q.id = r.questao_id
      where r.estudante_id = auth.uid() and (v_res = 'todas' or r.correta = (v_res = 'acertos'))
      order by r.criado_em desc, r.id desc limit v_lim offset v_off
    ) z), '[]')
  );
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Listas de exercícios (PDF)
-- ---------------------------------------------------------------------
create or replace function public.montar_lista(p_titulo text, p_filtros jsonb, p_quantidade integer)
returns uuid language plpgsql volatile security definer set search_path = public as $$
declare
  v_ids uuid[];
  v_id uuid;
begin
  perform public.exigir_usuario_ativo();
  if char_length(trim(coalesce(p_titulo, ''))) not between 3 and 120 then
    raise exception 'Dê um título de 3 a 120 caracteres à lista' using errcode = '22023';
  end if;
  if coalesce(p_quantidade, 0) not between 1 and 60 then
    raise exception 'A lista pode ter de 1 a 60 questões' using errcode = '22023';
  end if;
  if (select count(*) from public.listas where autor_id = auth.uid()) >= 300 then
    raise exception 'Limite de 300 listas atingido: apague listas antigas' using errcode = '54000';
  end if;
  v_ids := array(select f.id from public.estudo_filtrar(coalesce(p_filtros, '{}')) f(id) order by random() limit p_quantidade);
  if cardinality(v_ids) = 0 then
    raise exception 'Nenhuma questão encontrada com esses filtros' using errcode = 'P0002';
  end if;
  insert into public.listas (autor_id, titulo, filtros, questoes)
  values (auth.uid(), trim(p_titulo), coalesce(p_filtros, '{}'), v_ids)
  returning id into v_id;
  return v_id;
end;
$$;

-- Conteúdo para impressão. Versão 'estudante': questões + gabarito (folha final).
-- Versão 'professor' (só professor/instituição/admin): + resolução completa.
-- Questões que deixaram de estar liberadas são omitidas (e contadas).
create or replace function public.lista_impressao(p_lista uuid, p_versao text default 'estudante')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  l public.listas;
  v_prof boolean := p_versao = 'professor';
begin
  perform public.exigir_usuario_ativo();
  select * into l from public.listas where id = p_lista;
  if l.id is null or not (l.autor_id = auth.uid() or public.is_admin()) then
    raise exception 'Lista não encontrada' using errcode = 'P0002';
  end if;
  if v_prof and not public.eh_professor_ou_admin() then
    raise exception 'A versão do professor é exclusiva de professores' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'id', l.id, 'titulo', l.titulo, 'criado_em', l.criado_em, 'filtros', l.filtros,
    'total_original', cardinality(l.questoes),
    'questoes', coalesce((
      select jsonb_agg(
        case when v_prof then public.questao_json_estudo(u.id) || jsonb_build_object('resolucao', public.questao_json_resolucao(u.id))
             else public.questao_json_estudo(u.id) || jsonb_build_object('gabarito', (select gabarito from public.questoes where id = u.id))
        end order by u.n)
      from unnest(l.questoes) with ordinality u(id, n)
      where public.questao_publicada(u.id)
    ), '[]')
  );
end;
$$;

-- ---------------------------------------------------------------------
-- 7. Permissões de execução: só usuários logados
-- ---------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'public.estudo_buscar(jsonb)', 'public.estudo_sessao(jsonb, integer)', 'public.estudo_questao(uuid)',
    'public.estudo_resolucao(uuid)', 'public.responder_questao(uuid, text, integer)', 'public.meu_desempenho(text)',
    'public.mapa_estudo()', 'public.meu_historico(jsonb)', 'public.montar_lista(text, jsonb, integer)',
    'public.lista_impressao(uuid, text)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 8. Importação de listas em Word (.docx) da pasta quimicapdf
-- ---------------------------------------------------------------------
-- Licença para questões de vestibulares/concursos usadas com a instituição de origem citada
-- (decisão do administrador da plataforma, registrada em 10/12/2026).
alter type public.licenca_questao add value if not exists 'citacao_fonte';

alter table public.questoes add column if not exists assinatura text;          -- detecta questões repetidas entre arquivos
alter table public.questoes add column if not exists notas_importacao text not null default '';
create index if not exists questoes_assinatura on public.questoes (assinatura) where assinatura is not null;

alter table public.importacoes add column if not exists tipo text not null default 'pdf';
do $$ begin
  alter table public.importacoes add constraint importacoes_tipo check (tipo in ('pdf', 'docx'));
exception when duplicate_object then null; end $$;

-- Pendências: acrescenta a descrição das imagens importadas (texto alternativo é obrigatório de verdade)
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
  select count(*) into n from public.questao_imagens i where i.questao_id = q and i.alt like 'PENDENTE:%';
  if n > 0 then p := array_append(p, 'Escreva a descrição (texto alternativo) de ' || n || ' imagem(ns)'); end if;
  if position('FIGURA PENDENTE' in x.contexto || x.enunciado) > 0 or exists (
       select 1 from public.questao_alternativas a where a.questao_id = q and position('FIGURA PENDENTE' in a.texto) > 0) then
    p := array_append(p, 'Há figura que não pôde ser importada do Word (insira a imagem)');
  end if;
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

-- Quais assinaturas já existem no banco (para não importar a mesma questão duas vezes). Só admin.
create or replace function public.assinaturas_existentes(p_assinaturas text[])
returns text[] language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Somente a administração importa questões' using errcode = '42501'; end if;
  return coalesce(array(select distinct assinatura from public.questoes where assinatura = any (p_assinaturas)), '{}');
end;
$$;
revoke execute on function public.assinaturas_existentes(text[]) from public, anon;
grant execute on function public.assinaturas_existentes(text[]) to authenticated;
