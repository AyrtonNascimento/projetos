import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase, traduzirErro } from '../../../lib/supabase'
import { useAuth } from '../../../lib/auth'
import { areaDaDisciplina, useCatalogos } from '../../../lib/questoes/catalogos'
import { carregarQuestao, comUrls, enviarImagem, pendencias, questaoVazia, salvarQuestao } from '../../../lib/questoes/dados'
import {
  LETRAS, NOME_DIFICULDADE, NOME_LICENCA, NOME_ORIGEM, NOME_STATUS, habCodigo,
  type Dificuldade, type Letra, type Licenca, type Origem, type QuestaoCompleta, type Questao,
} from '../../../lib/questoes/tipos'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'
import { AjudaFormatacao, CampoRico } from '../../../components/questoes/CampoRico'
import { VisualQuestao, imagensResolvidas } from '../../../components/questoes/VisualQuestao'
import { RecortePagina } from '../../../components/questoes/RecortePagina'

type Msg = { tipo: 'erro' | 'sucesso' | 'info'; texto: string } | null

export default function EditorQuestao() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const ehAdmin = profile?.perfil === 'admin'
  const { cat, erro: erroCat } = useCatalogos()

  const [qc, setQc] = useState<QuestaoCompleta | null>(null)
  const [msg, setMsg] = useState<Msg>(null)
  const [pend, setPend] = useState<string[] | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [previa, setPrevia] = useState(false)

  useEffect(() => {
    if (!cat) return
    if (!id) {
      const quim = cat.disciplinas.find((d) => d.slug === 'quimica') ?? cat.disciplinas[0]
      setQc(questaoVazia(quim.id))
      return
    }
    carregarQuestao(id)
      .then((r) => { setQc(r); return pendencias(id) })
      .then(setPend)
      .catch((e) => setMsg({ tipo: 'erro', texto: traduzirErro(e.message) }))
  }, [id, cat])

  const imgs = useMemo(() => (qc ? imagensResolvidas(qc) : []), [qc])

  if (erroCat) return <Alerta tipo="erro">{erroCat}</Alerta>
  if (!cat || !qc) return msg ? <Alerta tipo={msg.tipo}>{msg.texto}</Alerta> : <Carregando />

  const q = qc.questao
  const bloqueada = q.status === 'aprovada' && !ehAdmin
  const setQ = (p: Partial<Questao>) => setQc((x) => x && { ...x, questao: { ...x.questao, ...p } })
  const setAlt = (l: Letra, campo: 'texto' | 'comentario', v: string) =>
    setQc((x) => x && { ...x, alternativas: x.alternativas.map((a) => (a.letra === l ? { ...a, [campo]: v } : a)) })

  const disciplina = cat.disciplinas.find((d) => d.id === q.disciplina_id)
  const area = areaDaDisciplina(disciplina)
  const habsArea = cat.habilidades.filter((h) => h.area === area)
  const compsArea = cat.competencias.filter((c) => c.area === area)

  async function salvar(novoStatus?: Questao['status']): Promise<string | null> {
    if (!qc) return null
    setSalvando(true); setMsg(null)
    try {
      const alvo = { ...qc, questao: { ...qc.questao, status: novoStatus ?? qc.questao.status } }
      const novoId = await salvarQuestao(alvo)
      setQc((x) => x && { ...x, questao: { ...x.questao, id: novoId, status: alvo.questao.status } })
      setPend(await pendencias(novoId))
      setMsg({ tipo: 'sucesso', texto: novoStatus === 'em_revisao' ? 'Enviada para revisão.' : 'Questão salva.' })
      if (!id) navigate(`/app/questoes/${novoId}/editar`, { replace: true })
      return novoId
    } catch (e) {
      setMsg({ tipo: 'erro', texto: traduzirErro((e as Error).message) })
      return null
    } finally {
      setSalvando(false)
    }
  }

  async function aprovar(publicar: boolean) {
    const qid = await salvar()
    if (!qid) return
    const { error } = await supabase.rpc('aprovar_questao', { q: qid, publicar })
    if (error) return setMsg({ tipo: 'erro', texto: traduzirErro(error.message) })
    const r = await carregarQuestao(qid)
    setQc(r)
    setMsg({ tipo: 'sucesso', texto: publicar ? 'Questão aprovada e publicada no banco.' : 'Questão aprovada (privada).' })
  }

  async function excluir() {
    if (!q.id || !confirm('Excluir esta questão definitivamente?')) return
    const { error } = await supabase.from('questoes').delete().eq('id', q.id)
    if (error) return setMsg({ tipo: 'erro', texto: traduzirErro(error.message) })
    navigate('/app/questoes', { replace: true })
  }

  async function adicionarImagem(arquivo: Blob, largura?: number, altura?: number, ext = 'png') {
    let qid = q.id
    if (!qid) { qid = (await salvar()) ?? undefined; if (!qid) return }
    try {
      const caminho = await enviarImagem(qid, arquivo, ext)
      const ordem = Math.max(0, ...qc!.imagens.map((i) => i.ordem)) + 1
      const [nova] = await comUrls([{ ordem, caminho, alt: '', legenda: '', largura, altura }])
      setQc((x) => x && { ...x, imagens: [...x.imagens, nova] })
      setMsg({ tipo: 'info', texto: `Imagem ${ordem} adicionada. Escreva o texto alternativo e use ![descrição](img:${ordem}) onde ela deve aparecer; depois salve.` })
    } catch (e) {
      setMsg({ tipo: 'erro', texto: traduzirErro((e as Error).message) })
    }
  }

  const vinculadas = new Map(qc.habilidades.map((h) => [h.habilidade_id, h]))
  const conteudosSel = new Map(qc.conteudos.map((c) => [c.conteudo_id, c]))

  const doImport = !!(q.importacao_id && q.paginas_origem?.length)

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link to="/app/questoes" className="text-sm font-semibold text-primaria underline">← Banco de questões</Link>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{id ? 'Editar questão' : 'Nova questão'}</h1>
          <p className="mt-1 flex flex-wrap gap-2 text-sm">
            <Selo>{NOME_STATUS[q.status]}</Selo>
            <Selo>{q.visibilidade === 'publica' ? 'Pública' : 'Privada'}</Selo>
            {q.fonte && <Selo>{q.fonte}</Selo>}
          </p>
        </div>
        <button type="button" className="btn btn-secundario" onClick={() => setPrevia((p) => !p)} aria-pressed={previa}>
          {previa ? 'Voltar a editar' : 'Ver como o estudante'}
        </button>
      </header>

      <div aria-live="polite">{msg && <Alerta tipo={msg.tipo}>{msg.texto}</Alerta>}</div>
      {bloqueada && <Alerta tipo="info">Esta questão já foi aprovada. Só a administração pode alterá-la.</Alerta>}
      {q.notas_importacao && (
        <details className="cartao mt-4 p-4" open={q.status === 'rascunho'}>
          <summary className="cursor-pointer font-bold">Notas da importação</summary>
          <ul className="mt-2 list-disc pl-5 text-sm">{q.notas_importacao.split('\n').map((n, i) => <li key={i}>{n}</li>)}</ul>
        </details>
      )}

      {previa ? (
        <div className="cartao"><VisualQuestao qc={qc} /></div>
      ) : (
        <div className={doImport ? 'grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]' : ''}>
          {doImport && (
            <aside className="xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] xl:overflow-y-auto">
              <Secao titulo="Caderno original" aberta>
                {q.resolucao_original && (
                  <details className="mb-3 rounded-xl bg-superficie-2 p-3 text-sm">
                    <summary className="cursor-pointer font-semibold">Resolução da fonte (referência interna)</summary>
                    <p className="mt-2 whitespace-pre-line">{q.resolucao_original}</p>
                  </details>
                )}
                <RecortePagina
                  importacaoId={q.importacao_id!}
                  paginas={q.paginas_origem!}
                  podeRecortar={!bloqueada}
                  onRecorte={(png, w, h) => adicionarImagem(png, w, h)}
                />
              </Secao>
            </aside>
          )}

          <fieldset disabled={bloqueada} className="flex min-w-0 flex-col gap-4">
            <Secao titulo="1. Classificação" aberta>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Sel rotulo="Disciplina principal" valor={String(q.disciplina_id)} onChange={(v) => setQ({ disciplina_id: Number(v) })}
                  opcoes={cat.disciplinas.map((d) => [String(d.id), d.nome + (d.ativa ? '' : ' (inativa)')])} />
                <Sel rotulo="Série de referência" valor={q.serie ? String(q.serie) : ''} onChange={(v) => setQ({ serie: v ? Number(v) : null })}
                  opcoes={[['', 'Selecione'], ['1', '1º ano'], ['2', '2º ano'], ['3', '3º ano']]} />
                <Sel rotulo="Dificuldade" valor={q.dificuldade ?? ''} onChange={(v) => setQ({ dificuldade: (v || null) as Dificuldade | null })}
                  opcoes={[['', 'Selecione'], ...Object.entries(NOME_DIFICULDADE)]} />
                <Sel rotulo="Origem" valor={q.origem} onChange={(v) => setQ({ origem: v as Origem })} opcoes={Object.entries(NOME_ORIGEM)} />
                <div className="campo">
                  <label htmlFor="fonte" className="rotulo">Fonte (prova, obra, número)</label>
                  <input id="fonte" className="entrada" value={q.fonte ?? ''} onChange={(e) => setQ({ fonte: e.target.value })} placeholder="Ex.: ENEM 2023, 2º dia, questão 101" />
                </div>
                <div className="campo">
                  <label htmlFor="ano" className="rotulo">Ano de aplicação{q.origem === 'enem_oficial' ? ' *' : ''}</label>
                  <input id="ano" type="number" min={1998} max={2100} className="entrada" value={q.ano_aplicacao ?? ''} onChange={(e) => setQ({ ano_aplicacao: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <Sel rotulo="Licença de uso" valor={q.licenca} onChange={(v) => setQ({ licenca: v as Licenca })}
                  opcoes={Object.entries(NOME_LICENCA)} className="sm:col-span-2 lg:col-span-1" />
              </div>
              {q.licenca === 'terceiros_uso_interno' && (
                <p className="mt-3 text-sm text-texto-suave">Questões “só uso interno” nunca aparecem para estudantes nem em PDFs distribuídos, mesmo se aprovadas.</p>
              )}
            </Secao>

            <Secao titulo="2. Texto da questão" aberta>
              <div className="flex flex-col gap-4">
                <AjudaFormatacao />
                <CampoRico rotulo="Texto de contextualização (texto-base, com a fonte)" valor={q.contexto} onChange={(v) => setQ({ contexto: v })} imagens={imgs} linhas={7} />
                <CampoRico rotulo="Enunciado (comando)" valor={q.enunciado} onChange={(v) => setQ({ enunciado: v })} imagens={imgs} obrigatorio />
              </div>
            </Secao>

            <Secao titulo={`3. Imagens, gráficos e tabelas (${qc.imagens.length})`} aberta={qc.imagens.length > 0}>
              <div className="flex flex-col gap-4">
                {qc.imagens.map((im) => (
                  <div key={im.ordem} className="grid gap-3 rounded-xl border border-borda p-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
                    {im.url ? <img src={im.url} alt="" className="max-h-32 w-full rounded-lg bg-white object-contain" /> : <span className="text-sm">sem prévia</span>}
                    <div className="flex flex-col gap-2">
                      <p className="text-sm">Imagem {im.ordem} — use <code className="rounded bg-superficie-2 px-1">![descrição](img:{im.ordem})</code></p>
                      <div className="campo">
                        <label className="rotulo" htmlFor={`alt-${im.ordem}`}>Texto alternativo (para leitores de tela) *</label>
                        <input id={`alt-${im.ordem}`} className="entrada" value={im.alt}
                          onChange={(e) => setQc((x) => x && { ...x, imagens: x.imagens.map((i) => (i.ordem === im.ordem ? { ...i, alt: e.target.value } : i)) })} />
                      </div>
                      <div className="campo">
                        <label className="rotulo" htmlFor={`leg-${im.ordem}`}>Legenda / fonte (opcional)</label>
                        <input id={`leg-${im.ordem}`} className="entrada" value={im.legenda}
                          onChange={(e) => setQc((x) => x && { ...x, imagens: x.imagens.map((i) => (i.ordem === im.ordem ? { ...i, legenda: e.target.value } : i)) })} />
                      </div>
                      <button type="button" className="btn btn-texto self-start text-erro" onClick={() => setQc((x) => x && { ...x, imagens: x.imagens.filter((i) => i.ordem !== im.ordem) })}>
                        Remover imagem
                      </button>
                    </div>
                  </div>
                ))}
                <div className="campo">
                  <label htmlFor="nova-img" className="rotulo">Enviar imagem do computador (PNG, JPG, WebP ou SVG, até 5 MB)</label>
                  <input id="nova-img" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="entrada"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) void adicionarImagem(f, undefined, undefined, f.name.split('.').pop()?.toLowerCase() || 'png')
                      e.target.value = ''
                    }} />
                </div>
              </div>
            </Secao>

            <Secao titulo="4. Alternativas e gabarito" aberta>
              <fieldset className="flex flex-col gap-4">
                <legend className="sr-only">Alternativas</legend>
                {LETRAS.map((l) => {
                  const a = qc.alternativas.find((x) => x.letra === l)!
                  return (
                    <div key={l} className={`flex flex-col gap-3 rounded-xl border-2 p-3 ${q.gabarito === l ? 'border-sucesso' : 'border-borda'}`}>
                      <label className="flex items-center gap-2 font-bold">
                        <input type="radio" name="gabarito" checked={q.gabarito === l} onChange={() => setQ({ gabarito: l })} className="h-5 w-5 accent-[var(--sucesso)]" />
                        Alternativa {l} {q.gabarito === l && <span className="text-sm text-sucesso">(correta)</span>}
                      </label>
                      <CampoRico rotulo={`Texto da alternativa ${l}`} valor={a.texto} onChange={(v) => setAlt(l, 'texto', v)} imagens={imgs} linhas={2} />
                      <CampoRico rotulo={`Comentário: por que a ${l} ${q.gabarito === l ? 'está correta' : 'está incorreta'}`} valor={a.comentario} onChange={(v) => setAlt(l, 'comentario', v)} imagens={imgs} linhas={2} />
                    </div>
                  )
                })}
                {!q.gabarito && <p className="text-sm font-semibold text-erro">Gabarito ainda não definido: marque a alternativa correta.</p>}
              </fieldset>
            </Secao>

            <Secao titulo="5. Resolução comentada" aberta>
              <div className="flex flex-col gap-4">
                <CampoRico rotulo="Parte 1 — Interpretação do enunciado" valor={q.res_interpretacao} onChange={(v) => setQ({ res_interpretacao: v })} imagens={imgs} />
                <CampoRico rotulo="Parte 2 — Fundamentação científica" valor={q.res_fundamentacao} onChange={(v) => setQ({ res_fundamentacao: v })} imagens={imgs} />
                <CampoRico rotulo="Parte 3 — Resolução passo a passo (fórmulas, substituições, unidades)" valor={q.res_passo_a_passo} onChange={(v) => setQ({ res_passo_a_passo: v })} imagens={imgs} linhas={6} />
                <p className="text-sm text-texto-suave">Parte 4 — a análise de cada alternativa fica nos comentários da seção 4.</p>
                <CampoRico rotulo="Parte 5 — Síntese do conhecimento e dicas para questões semelhantes" valor={q.res_sintese} onChange={(v) => setQ({ res_sintese: v })} imagens={imgs} />
              </div>
            </Secao>

            <Secao titulo={`6. Conteúdos (${qc.conteudos.length})`} aberta>
              <p className="mb-3 text-sm text-texto-suave">Marque todos os conteúdos mobilizados (podem ser de séries ou disciplinas diferentes) e indique o principal.</p>
              <div className="flex flex-col gap-3">
                {cat.disciplinas.filter((d) => cat.conteudos.some((c) => c.disciplina_id === d.id)).map((d) => (
                  <details key={d.id} open={d.id === q.disciplina_id} className="rounded-xl border border-borda p-3">
                    <summary className="cursor-pointer font-semibold">{d.nome}</summary>
                    {[1, 2, 3].map((s) => {
                      const lista = cat.conteudos.filter((c) => c.disciplina_id === d.id && c.serie === s && (c.ativo || conteudosSel.has(c.id)))
                      if (!lista.length) return null
                      return (
                        <fieldset key={s} className="mt-3">
                          <legend className="text-sm font-bold text-texto-suave">{s}º ano</legend>
                          <div className="mt-1 grid gap-1 sm:grid-cols-2">
                            {lista.map((c) => {
                              const sel = conteudosSel.get(c.id)
                              return (
                                <div key={c.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 hover:bg-superficie-2">
                                  <label className="flex min-w-0 items-center gap-2">
                                    <input type="checkbox" checked={!!sel} className="h-5 w-5 shrink-0 accent-[var(--primaria)]"
                                      onChange={(e) => setQc((x) => x && {
                                        ...x,
                                        conteudos: e.target.checked
                                          ? [...x.conteudos, { conteudo_id: c.id, principal: x.conteudos.length === 0 }]
                                          : x.conteudos.filter((k) => k.conteudo_id !== c.id),
                                      })} />
                                    <span>{c.nome}</span>
                                  </label>
                                  {sel && (
                                    <label className="flex shrink-0 items-center gap-1 text-xs font-semibold">
                                      <input type="radio" name="principal" checked={sel.principal}
                                        onChange={() => setQc((x) => x && { ...x, conteudos: x.conteudos.map((k) => ({ ...k, principal: k.conteudo_id === c.id })) })} />
                                      principal
                                    </label>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </fieldset>
                      )
                    })}
                  </details>
                ))}
              </div>
            </Secao>

            <Secao titulo={`7. Competências e habilidades do ENEM (${qc.habilidades.length})`} aberta>
              <p className="mb-3 text-sm text-texto-suave">
                Vincule só as habilidades efetivamente mobilizadas. Cada vínculo precisa de <strong>validação pedagógica</strong> de um professor ou da administração antes da aprovação.
              </p>
              <div className="flex flex-col gap-3">
                {compsArea.map((c) => (
                  <details key={c.id} open={habsArea.some((h) => h.competencia_id === c.id && vinculadas.has(h.id))} className="rounded-xl border border-borda p-3">
                    <summary className="cursor-pointer font-semibold">Competência de área {c.numero}</summary>
                    <p className="mt-2 text-sm text-texto-suave">{c.descricao}</p>
                    <ul className="mt-2 flex flex-col gap-2">
                      {habsArea.filter((h) => h.competencia_id === c.id).map((h) => {
                        const v = vinculadas.get(h.id)
                        return (
                          <li key={h.id} className={`rounded-lg p-2 ${v ? 'bg-superficie-2' : ''}`}>
                            <label className="flex gap-2">
                              <input type="checkbox" checked={!!v} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--primaria)]"
                                onChange={(e) => setQc((x) => x && {
                                  ...x,
                                  habilidades: e.target.checked ? [...x.habilidades, { habilidade_id: h.id, validada: false }] : x.habilidades.filter((k) => k.habilidade_id !== h.id),
                                })} />
                              <span><strong>{habCodigo(h)}</strong> — {h.descricao}</span>
                            </label>
                            {v && (
                              <label className="ml-7 mt-2 flex items-center gap-2 text-sm font-semibold">
                                <input type="checkbox" checked={v.validada} className="h-5 w-5 accent-[var(--sucesso)]"
                                  onChange={(e) => setQc((x) => x && { ...x, habilidades: x.habilidades.map((k) => (k.habilidade_id === h.id ? { ...k, validada: e.target.checked } : k)) })} />
                                {v.validada ? 'Validada pedagogicamente' : 'Sugerida — marcar como validada'}
                                {v.validada_em && <span className="font-normal text-texto-suave">em {new Date(v.validada_em).toLocaleDateString('pt-BR')}</span>}
                              </label>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </details>
                ))}
                {!compsArea.length && <p className="text-sm text-texto-suave">A matriz desta área ainda não foi cadastrada.</p>}
              </div>
            </Secao>
          </fieldset>
        </div>
      )}

      {/* Pendências e ações */}
      <section className="cartao sticky bottom-2 z-20 flex flex-col gap-3 shadow-lg" aria-label="Ações">
        {pend && pend.length > 0 && (
          <details>
            <summary className="cursor-pointer text-sm font-semibold">Falta para aprovar: {pend.length} item(ns)</summary>
            <ul className="mt-2 list-disc pl-5 text-sm text-texto-suave">{pend.map((p) => <li key={p}>{p}</li>)}</ul>
          </details>
        )}
        {pend && pend.length === 0 && q.status !== 'aprovada' && <p className="text-sm font-semibold text-sucesso">Questão completa: pronta para aprovação.</p>}
        <div className="flex flex-wrap gap-2">
          {!bloqueada && <button type="button" className="btn btn-primario" disabled={salvando} onClick={() => void salvar()}>{salvando ? 'Salvando…' : 'Salvar'}</button>}
          {!ehAdmin && !bloqueada && q.status === 'rascunho' && (
            <button type="button" className="btn btn-secundario" disabled={salvando} onClick={() => void salvar('em_revisao')}>Enviar para revisão</button>
          )}
          {ehAdmin && q.status !== 'aprovada' && (
            <>
              <button type="button" className="btn btn-destaque" disabled={salvando || q.licenca === 'terceiros_uso_interno'} onClick={() => void aprovar(true)}
                title={q.licenca === 'terceiros_uso_interno' ? 'Licença só para uso interno: aprove como privada' : undefined}>
                Aprovar e publicar
              </button>
              <button type="button" className="btn btn-secundario" disabled={salvando} onClick={() => void aprovar(false)}>Aprovar (privada)</button>
            </>
          )}
          {ehAdmin && q.id && q.status !== 'arquivada' && (
            <button type="button" className="btn btn-secundario" disabled={salvando} onClick={() => void salvar('arquivada')}>Arquivar</button>
          )}
          {ehAdmin && q.status === 'aprovada' && (
            <button type="button" className="btn btn-secundario" disabled={salvando} onClick={() => void salvar('em_revisao')}>Reabrir para revisão</button>
          )}
          {q.id && (ehAdmin || q.status !== 'aprovada') && <button type="button" className="btn btn-texto text-erro" onClick={() => void excluir()}>Excluir</button>}
        </div>
      </section>
    </div>
  )
}

function Secao({ titulo, aberta, children }: { titulo: string; aberta?: boolean; children: ReactNode }) {
  return (
    <details open={aberta} className="cartao group">
      <summary className="cursor-pointer list-none text-lg font-bold">
        <span className="flex items-center justify-between gap-3">{titulo}<span aria-hidden="true" className="text-primaria group-open:rotate-90">›</span></span>
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  )
}

function Sel({ rotulo, valor, onChange, opcoes, className = '' }: { rotulo: string; valor: string; onChange: (v: string) => void; opcoes: [string, string][]; className?: string }) {
  const id = `sel-${rotulo.replace(/\W+/g, '-')}`
  return (
    <div className={`campo ${className}`}>
      <label htmlFor={id} className="rotulo">{rotulo}</label>
      <select id={id} className="entrada" value={valor} onChange={(e) => onChange(e.target.value)}>
        {opcoes.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
      </select>
    </div>
  )
}

const Selo = ({ children }: { children: ReactNode }) => <span className="rounded-full bg-superficie-2 px-2.5 py-0.5 font-semibold">{children}</span>
