// Testa as migrações num PostgreSQL embutido (PGlite) com uma imitação mínima do Supabase
// (schemas auth/storage, papéis anon/authenticated/service_role e auth.uid() via JWT simulado).
// Uso: node scripts/testes/testar-sql.mjs
import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'

const db = new PGlite()
let falhas = 0
const ok = (cond, nome) => { console.log(`${cond ? '✓' : '✗'} ${nome}`); if (!cond) falhas++ }

await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; create schema storage;
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role', true), '') $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name, '/') $$;
  grant all on all tables in schema public to service_role;
  alter default privileges in schema public grant all on tables to service_role;
`)

for (const f of ['0001_fase1.sql', '0002_fase2_banco_questoes.sql', '0003_fase3_estudante.sql']) {
  try { await db.exec(fs.readFileSync(`supabase/migrations/${f}`, 'utf8')); ok(true, `migração ${f} executa`) }
  catch (e) { ok(false, `migração ${f}: ${e.message}`); process.exit(1) }
}
// segunda execução (idempotência)
for (const f of ['0002_fase2_banco_questoes.sql', '0003_fase3_estudante.sql']) {
  try { await db.exec(fs.readFileSync(`supabase/migrations/${f}`, 'utf8')); ok(true, `migração ${f} pode ser reexecutada`) }
  catch (e) { ok(false, `reexecução ${f}: ${e.message}`) }
}
await db.exec(`grant all on all tables in schema public to service_role;`)

const ADMIN = '00000000-0000-0000-0000-00000000000a'
const PROF = '00000000-0000-0000-0000-00000000000b'
const ALUNO = '00000000-0000-0000-0000-00000000000c'
const meta = (perfil, nasc = '2000-01-01', extra = {}) => JSON.stringify({ nome_completo: 'Pessoa Teste', data_nascimento: nasc, perfil, uf: 'AL', municipio: 'Maceió', termos_versao: '2026-12', ...extra })

// Cadastros
await db.query(`insert into auth.users values ($1,'adm@x.com',$2),($3,'prof@x.com',$4),($5,'aluno@x.com',$6)`,
  [ADMIN, meta('estudante'), PROF, meta('professor'), ALUNO, meta('admin')])
const perfis = (await db.query(`select id, perfil from public.profiles order by email`)).rows
ok(perfis.find((p) => p.id === ALUNO)?.perfil === 'estudante', 'cadastro pedindo perfil "admin" vira estudante')
try { await db.query(`insert into auth.users values (gen_random_uuid(),'crianca@x.com',$1)`, [meta('estudante', '2018-05-01')]); ok(false, 'criança sem responsável é recusada') }
catch { ok(true, 'criança (< 12) sem responsável é recusada') }
await db.query(`insert into auth.users values (gen_random_uuid(),'crianca2@x.com',$1)`, [meta('estudante', '2018-05-01', { responsavel_nome: 'Mãe Teste', responsavel_email: 'mae@x.com' })])
ok(true, 'criança com responsável é aceita')

// Promove admin como service_role (como o script criar-admin)
await db.exec(`set role service_role; select set_config('request.jwt.claim.role','service_role',false);`)
await db.query(`update public.profiles set perfil='admin' where id=$1`, [ADMIN])
await db.exec(`reset role; select set_config('request.jwt.claim.role','',false);`)

async function como(uid, sql, params = []) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${uid}',false); select set_config('request.jwt.claim.role','authenticated',false);`)
  try { return await db.query(sql, params) } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub','',false); select set_config('request.jwt.claim.role','',false);`) }
}
async function falha(uid, sql, params, nome) {
  try { const r = await como(uid, sql, params); ok(r.affectedRows === 0, nome + (r.affectedRows ? ' (executou!)' : ' (0 linhas)')) }
  catch { ok(true, nome) }
}

// Fase 1: escalonamento de privilégio
await como(ALUNO, `update public.profiles set perfil='admin', ativo=true where id=$1`, [ALUNO])
ok((await db.query(`select perfil from public.profiles where id=$1`, [ALUNO])).rows[0].perfil === 'estudante', 'estudante não consegue virar admin')
ok((await como(ALUNO, `select count(*)::int n from public.profiles`)).rows[0].n === 1, 'estudante só lê o próprio perfil')
ok((await como(ADMIN, `select count(*)::int n from public.profiles`)).rows[0].n >= 3, 'admin lê todos os perfis')
await falha(ADMIN, `update public.profiles set perfil='estudante' where id=$1`, [ADMIN], 'admin não remove o próprio acesso')

// Fase 2: catálogos
ok((await db.query(`select count(*)::int n from public.habilidades where area='CN'`)).rows[0].n === 30, '30 habilidades de CN cadastradas')
ok((await db.query(`select count(*)::int n from public.competencias where area='CN'`)).rows[0].n === 8, '8 competências de CN')
ok((await db.query(`select count(*)::int n from public.conteudos`)).rows[0].n === 48, '48 conteúdos de Química')
await falha(PROF, `insert into public.conteudos (disciplina_id, serie, nome) values (1,1,'X')`, [], 'professor não cria conteúdo')

// Questões
await falha(ALUNO, `insert into public.questoes (disciplina_id, enunciado) values (1,'x')`, [], 'estudante não cria questão')
const qid = (await como(PROF, `insert into public.questoes (disciplina_id, enunciado, status) values (1,'Qual o pH?','rascunho') returning id`)).rows[0].id
ok(!!qid, 'professor cria questão (rascunho)')
await falha(PROF, `update public.questoes set status='aprovada' where id=$1`, [qid], 'professor não aprova a própria questão')
await falha(PROF, `update public.questoes set visibilidade='publica' where id=$1`, [qid], 'professor não publica sem aprovação')
ok((await como(ALUNO, `select count(*)::int n from public.questoes`)).rows[0].n === 0, 'estudante não vê rascunhos')
await falha(ADMIN, `update public.questoes set status='aprovada' where id=$1`, [qid], 'nem o admin aprova por UPDATE direto')

// aprovar incompleta deve falhar
try { await como(ADMIN, `select public.aprovar_questao($1, true)`, [qid]); ok(false, 'aprovar incompleta falha') }
catch (e) { ok(/incompleta/.test(e.message), 'aprovar questão incompleta é recusado com a lista de pendências') }

// completa a questão como professor
await como(PROF, `update public.questoes set contexto='Texto', gabarito='B', serie=2, dificuldade='media', res_interpretacao='a', res_fundamentacao='b', res_passo_a_passo='c', res_sintese='d' where id=$1`, [qid])
for (const l of 'ABCDE') await como(PROF, `insert into public.questao_alternativas values ($1,$2,'alt','coment')`, [qid, l])
const cont = (await db.query(`select id from public.conteudos where nome='pH e pOH'`)).rows[0].id
await como(PROF, `insert into public.questao_conteudos values ($1,$2,true)`, [qid, cont])
const h17 = (await db.query(`select id from public.habilidades where area='CN' and numero=17`)).rows[0].id
await como(PROF, `insert into public.questao_habilidades (questao_id, habilidade_id, validada) values ($1,$2,false)`, [qid, h17])
let pend = (await como(ADMIN, `select public.pendencias_questao($1) p`, [qid])).rows[0].p
ok(pend.length === 2 && pend.some((p) => /valide/.test(p)), 'habilidade só sugerida bloqueia a aprovação')
await como(PROF, `update public.questao_habilidades set validada=true, validada_por=$2 where questao_id=$1`, [qid, ALUNO])
const val = (await db.query(`select validada, validada_por from public.questao_habilidades where questao_id=$1`, [qid])).rows[0]
ok(val.validada && val.validada_por === PROF, 'validação registra quem validou (ignora valor enviado pelo cliente)')
pend = (await como(ADMIN, `select public.pendencias_questao($1) p`, [qid])).rows[0].p
ok(pend.length === 0, 'questão completa não tem pendências')
await como(ADMIN, `select public.aprovar_questao($1, true)`, [qid])
const aprov = (await db.query(`select status, visibilidade, revisado_por from public.questoes where id=$1`, [qid])).rows[0]
ok(aprov.status === 'aprovada' && aprov.visibilidade === 'publica' && aprov.revisado_por === ADMIN, 'admin aprova e publica pela porta de qualidade')
ok((await como(ALUNO, `select count(*)::int n from public.questoes`)).rows[0].n === 0, 'estudante não lê a tabela de questões (gabarito protegido)')
ok((await como(ALUNO, `select count(*)::int n from public.questao_alternativas`)).rows[0].n === 0, 'estudante não lê alternativas/comentários direto')
const PROF2 = '00000000-0000-0000-0000-00000000000d'
await db.query(`insert into auth.users values ($1,'prof2@x.com',$2)`, [PROF2, meta('professor')])
ok((await como(PROF2, `select count(*)::int n from public.questoes where id=$1`, [qid])).rows[0].n === 1, 'outro professor vê a questão publicada completa')
await falha(PROF, `update public.questoes set enunciado='mudei' where id=$1`, [qid], 'autor não edita questão já aprovada')

// licença de terceiros só uso interno nunca aparece para estudante
const q2 = (await como(ADMIN, `insert into public.questoes (disciplina_id, enunciado, origem, licenca, fonte) values (1,'Terceiros','terceiros','terceiros_uso_interno','Simulado X') returning id`)).rows[0].id
await db.query(`update public.questoes set status='aprovada', visibilidade='publica' where id=$1`, [q2]) // dono do banco
ok((await como(ALUNO, `select count(*)::int n from public.questoes where id=$1`, [q2])).rows[0].n === 0, 'questão "só uso interno" fica invisível ao estudante mesmo aprovada')

// importações: só admin
await falha(PROF, `insert into public.importacoes (fonte, arquivo_caderno) values ('x','y.pdf')`, [], 'professor não cria importação')
ok((await como(ADMIN, `insert into public.importacoes (fonte, arquivo_caderno) values ('x','y.pdf') returning id`)).rows.length === 1, 'admin cria importação')

// ---------------- Fase 3: estudante ----------------
const rpc = async (uid, sql, params = []) => (await como(uid, sql, params)).rows[0]
async function erro(uid, sql, params, nome, re) {
  try { await como(uid, sql, params); ok(false, nome + ' (executou!)') }
  catch (e) { ok(!re || re.test(e.message), nome + (re && !re.test(e.message) ? ` (erro inesperado: ${e.message})` : '')) }
}

const busca = (await rpc(ALUNO, `select public.estudo_buscar('{}'::jsonb) r`)).r
ok(busca.total === 1 && busca.itens[0].id === qid, 'banco do estudante lista só a questão liberada (não a de uso interno)')
ok((await rpc(ALUNO, `select public.estudo_buscar('{"conteudo":"${cont}","habilidade":"${h17}"}'::jsonb) r`)).r.total === 1, 'filtros por conteúdo e habilidade funcionam')
ok((await rpc(ALUNO, `select public.estudo_buscar('{"serie":"1"}'::jsonb) r`)).r.total === 0, 'filtro por série exclui outras séries')
const vq = (await rpc(ALUNO, `select public.estudo_questao($1) r`, [qid])).r
ok(vq.alternativas.length === 5 && !('gabarito' in vq) && !('comentario' in vq.alternativas[0]) && !('resolucao_original' in vq),
  'questão para responder vem sem gabarito, comentários nem texto da fonte')
await erro(ALUNO, `select public.estudo_questao($1)`, [q2], 'estudante não abre questão "só uso interno"', /indispon/)
await erro(ALUNO, `select public.estudo_resolucao($1)`, [qid], 'resolução bloqueada antes de responder', /Responda/)
await erro(ALUNO, `select public.questao_json_resolucao($1)`, [qid], 'função interna de resolução não é chamável')
await erro(ALUNO, `select public.estudo_filtrar('{}'::jsonb)`, [], 'função interna de filtro não é chamável')
await falha(ALUNO, `insert into public.respostas (estudante_id, questao_id, alternativa, correta) values ($1,$2,'A',true)`, [ALUNO, qid], 'estudante não grava resposta "correta" direto na tabela')
await erro(ALUNO, `select public.responder_questao($1,'A',10)`, [q2], 'não responde questão "só uso interno"', /indispon/)
await erro(ALUNO, `select public.responder_questao($1,'Z',10)`, [qid], 'alternativa inválida é recusada', /inv/)

const r1 = (await rpc(ALUNO, `select public.responder_questao($1,'a',40) r`, [qid])).r
ok(r1.correta === false && r1.gabarito === 'B' && r1.comentarios.length === 5 && r1.interpretacao === 'a', 'resposta errada: servidor corrige e revela gabarito e resolução')
const r2 = (await rpc(ALUNO, `select public.responder_questao($1,'B',99999) r`, [qid])).r
ok(r2.correta === true, 'resposta certa reconhecida')
ok((await db.query(`select max(tempo_segundos)::int t from public.respostas`)).rows[0].t === 1800, 'tempo por questão limitado a 30 min')
ok(!!(await rpc(ALUNO, `select public.estudo_resolucao($1) r`, [qid])).r.gabarito, 'depois de responder, a resolução abre')
ok((await rpc(ALUNO, `select public.estudo_buscar('{"situacao":"acertadas"}'::jsonb) r`)).r.total === 1, 'situação "acertadas" usa a última resposta')
ok((await rpc(ALUNO, `select public.estudo_buscar('{"situacao":"erradas"}'::jsonb) r`)).r.total === 0, 'situação "erradas" usa a última resposta')
ok((await rpc(ALUNO, `select public.estudo_buscar('{"situacao":"nao_resolvidas"}'::jsonb) r`)).r.total === 0, 'situação "não resolvidas"')

await como(ALUNO, `insert into public.metas_estudo (questoes_semana) values (30)`)
const d = (await rpc(ALUNO, `select public.meu_desempenho('America/Sao_Paulo') r`)).r
ok(d.total === 2 && d.acertos === 1 && d.tempo_segundos === 1840 && d.questoes_distintas === 1, 'desempenho: totais, acertos e tempo')
ok(d.semanas.length === 12 && d.meses.length === 12 && d.semanas[11].total === 2, 'desempenho: 12 semanas e 12 meses, semana atual com as respostas')
ok(d.sequencia_dias === 1 && d.semana_atual.total === 2 && d.meta.questoes_semana === 30, 'desempenho: sequência, semana atual e meta')
ok(d.por_conteudo.length === 1 && d.por_conteudo[0].total === 2 && d.por_habilidade[0].numero === 17 && d.por_competencia.length === 1, 'desempenho por conteúdo, habilidade e competência')
const dOutro = (await rpc(PROF2, `select public.meu_desempenho() r`)).r
ok(dOutro.total === 0, 'desempenho é individual (outro usuário não vê as respostas do estudante)')
ok((await como(PROF2, `select count(*)::int n from public.respostas`)).rows[0].n === 0, 'respostas de um não são lidas por outro')
const mapa = (await rpc(ALUNO, `select public.mapa_estudo() r`)).r
ok(mapa.total === 1 && mapa.resolvidas === 1 && mapa.conteudos[0].disponiveis === 1, 'mapa de estudo conta questões disponíveis e resolvidas')
const hist = (await rpc(ALUNO, `select public.meu_historico('{"resultado":"erros"}'::jsonb) r`)).r
ok(hist.total === 1 && hist.itens[0].alternativa === 'A' && hist.itens[0].disponivel, 'histórico filtra erros')

await erro(ALUNO, `select public.montar_lista('L', '{}'::jsonb, 5)`, [], 'lista exige título', /título/)
await erro(ALUNO, `select public.montar_lista('Lista vazia', '{"serie":"1"}'::jsonb, 5)`, [], 'lista sem questões é recusada', /Nenhuma/)
const lid = (await rpc(ALUNO, `select public.montar_lista('Minha lista de pH', '{}'::jsonb, 10) r`)).r
const imp = (await rpc(ALUNO, `select public.lista_impressao($1,'estudante') r`, [lid])).r
ok(imp.questoes.length === 1 && imp.questoes[0].gabarito === 'B' && !imp.questoes[0].resolucao, 'PDF do estudante: questões + gabarito, sem resolução')
await erro(ALUNO, `select public.lista_impressao($1,'professor')`, [lid], 'estudante não gera versão do professor', /professor/)
await erro(PROF2, `select public.lista_impressao($1,'estudante')`, [lid], 'lista de um não é aberta por outro', /encontrada/)
const lp = (await rpc(PROF2, `select public.montar_lista('Lista docente', '{}'::jsonb, 3) r`)).r
const impP = (await rpc(PROF2, `select public.lista_impressao($1,'professor') r`, [lp])).r
ok(impP.questoes[0].resolucao?.gabarito === 'B' && impP.questoes[0].resolucao.comentarios.length === 5, 'PDF do professor traz resolução completa')
await falha(ALUNO, `insert into public.listas (titulo, questoes) values ('forjada', array[$1]::uuid[])`, [q2], 'lista não pode ser forjada com questão de uso interno')
// questão retirada do banco some da impressão
await db.query(`update public.questoes set visibilidade='privada' where id=$1`, [qid])
const imp2 = (await rpc(ALUNO, `select public.lista_impressao($1,'estudante') r`, [lid])).r
ok(imp2.questoes.length === 0 && imp2.total_original === 1, 'questão despublicada sai da lista impressa')
await db.query(`update public.questoes set visibilidade='publica' where id=$1`, [qid])

// conta desativada não usa as funções
await db.query(`update public.profiles set ativo=false where id=$1`, [ALUNO])
await erro(ALUNO, `select public.responder_questao($1,'B',5)`, [qid], 'conta desativada não responde', /desativada/)
await db.query(`update public.profiles set ativo=true where id=$1`, [ALUNO])
await erro('', `select public.estudo_buscar('{}'::jsonb)`, [], 'sem login não acessa o banco')

// Importação Word: licença "instituição citada", repetidas e pendências de figura/descrição
await db.query(`update public.questoes set licenca='citacao_fonte', fonte='UFPE 2019', origem='terceiros', assinatura='txt:abc' where id=$1`, [qid])
ok((await rpc(ALUNO, `select public.estudo_buscar('{}'::jsonb) r`)).r.total === 1, 'questão de vestibular com instituição citada chega ao estudante')
ok((await rpc(ADMIN, `select public.assinaturas_existentes(array['txt:abc','txt:zzz']) r`)).r.join() === 'txt:abc', 'detecta questão já importada pela assinatura')
await erro(PROF, `select public.assinaturas_existentes(array['txt:abc'])`, [], 'só admin consulta assinaturas', /administra/)
const q3 = (await como(ADMIN, `insert into public.questoes (disciplina_id, enunciado, contexto) values (1,'x','**[⚠ FIGURA PENDENTE: imagem]**') returning id`)).rows[0].id
await como(ADMIN, `insert into public.questao_imagens (questao_id, ordem, caminho, alt) values ($1,1,'a/b.png','PENDENTE: descrever a imagem')`, [q3])
const pend3 = (await rpc(ADMIN, `select public.pendencias_questao($1) p`, [q3])).p
ok(pend3.some((p) => /figura/.test(p)) && pend3.some((p) => /descrição/.test(p)), 'figura não importada e imagem sem descrição viram pendências')

// LGPD: estudante apaga o próprio histórico
await como(ALUNO, `delete from public.respostas where estudante_id=$1`, [ALUNO])
ok((await rpc(ALUNO, `select public.meu_desempenho() r`)).r.total === 0, 'estudante apaga o próprio histórico')

console.log(falhas ? `\n${falhas} teste(s) falharam` : '\nTodos os testes passaram')
process.exit(falhas ? 1 : 0)
