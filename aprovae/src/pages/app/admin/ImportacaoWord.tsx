import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, traduzirErro } from '../../../lib/supabase'
import { useCatalogos } from '../../../lib/questoes/catalogos'
import { classificar, gravarQuestao, lerArquivo, marcarRepetidas, previaComImagens, type ArquivoLido, type ItemImport, type SemFonte } from '../../../lib/importacao/importarDocx'
import type { TipoQuestaoDocx } from '../../../lib/importacao/segmentarDocx'
import { NOME_LICENCA, NOME_ORIGEM } from '../../../lib/questoes/tipos'
import { Alerta } from '../../../components/Alerta'
import { Carregando } from '../../../components/Rotas'
import { TextoQuestao } from '../../../components/questoes/TextoQuestao'

const NOME_TIPO: Record<TipoQuestaoDocx, string> = {
  objetiva: 'Objetiva',
  imagem: 'Em imagem (transcrever)',
  discursiva: 'Discursiva (não importada)',
  somatoria: 'Somatória (não importada)',
  incompleta: 'Não reconhecida',
}
const POR_PAGINA = 25

export default function ImportacaoWord() {
  const { cat, erro: erroCat } = useCatalogos()
  const [semFonte, setSemFonte] = useState<SemFonte>('autoral')
  const [arquivos, setArquivos] = useState<Map<string, ArquivoLido>>(new Map())
  const [itens, setItens] = useState<ItemImport[]>([])
  const [lendo, setLendo] = useState('')
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'sucesso' | 'info'; texto: string } | null>(null)
  const [filtroTipo, setFiltroTipo] = useState<'' | TipoQuestaoDocx | 'selecionadas' | 'repetidas'>('')
  const [filtroArq, setFiltroArq] = useState('')
  const [pagina, setPagina] = useState(0)
  const [progresso, setProgresso] = useState<{ feitas: number; total: number; erros: string[] } | null>(null)
  const [resultado, setResultado] = useState<{ arquivo: string; importacao: string; n: number }[]>([])
  const [, forcar] = useState(0)

  const visiveis = useMemo(() => itens.filter((i) =>
    (!filtroArq || i.arquivo === filtroArq)
    && (!filtroTipo || (filtroTipo === 'selecionadas' ? i.selecionada : filtroTipo === 'repetidas' ? i.situacao !== 'nova' : i.q.tipo === filtroTipo && i.situacao === 'nova'))), [itens, filtroTipo, filtroArq])

  if (erroCat) return <Alerta tipo="erro">{erroCat}</Alerta>
  if (!cat) return <Carregando />

  async function ler(lista: FileList | null) {
    if (!lista?.length || !cat) return
    setMsg(null); setResultado([])
    const novos = new Map(arquivos)
    const todos = [...itens]
    try {
      for (const [n, f] of [...lista].entries()) {
        if (!f.name.toLowerCase().endsWith('.docx')) { setMsg({ tipo: 'erro', texto: `“${f.name}” não é .docx (Word 2007 ou mais novo). Abra no Word e salve como .docx.` }); continue }
        if (novos.has(f.name)) continue
        setLendo(`Lendo ${n + 1} de ${lista.length}: ${f.name}`)
        const { lido, itens: its } = await lerArquivo(f, cat.disciplinas, cat.conteudos)
        novos.set(f.name, lido)
        todos.push(...its)
      }
      setLendo('Procurando questões repetidas…')
      todos.forEach((i) => { if (i.situacao !== 'nova') { i.situacao = 'nova'; i.selecionada = i.q.tipo === 'objetiva' || i.q.tipo === 'imagem' } })
      await marcarRepetidas(todos)
      setArquivos(novos); setItens(todos); setPagina(0)
    } catch (e) {
      setMsg({ tipo: 'erro', texto: traduzirErro((e as Error).message) })
    } finally { setLendo('') }
  }

  const resumo = [...arquivos.keys()].map((nome) => {
    const its = itens.filter((i) => i.arquivo === nome)
    const c = (f: (i: ItemImport) => boolean) => its.filter(f).length
    return {
      nome, total: its.length,
      objetivas: c((i) => i.q.tipo === 'objetiva' && i.situacao === 'nova'),
      imagem: c((i) => i.q.tipo === 'imagem' && i.situacao === 'nova'),
      fora: c((i) => ['discursiva', 'somatoria', 'incompleta'].includes(i.q.tipo) && i.situacao === 'nova'),
      repetidas: c((i) => i.situacao !== 'nova'),
      gabarito: c((i) => !!i.q.gabarito && i.situacao === 'nova'),
      selecionadas: c((i) => i.selecionada),
    }
  })
  const selecionadas = itens.filter((i) => i.selecionada)

  async function importar() {
    if (!cat || !selecionadas.length) return
    if (!confirm(`Importar ${selecionadas.length} questão(ões) como rascunho? Elas só aparecem para estudantes depois de revisadas, completadas e aprovadas.`)) return
    setProgresso({ feitas: 0, total: selecionadas.length, erros: [] })
    const res: { arquivo: string; importacao: string; n: number }[] = []
    const erros: string[] = []
    let feitas = 0
    for (const nome of new Set(selecionadas.map((i) => i.arquivo))) {
      const lido = arquivos.get(nome)!
      const doArq = selecionadas.filter((i) => i.arquivo === nome)
      const { data, error } = await supabase.from('importacoes').insert({
        fonte: nome.replace(/\.docx$/i, ''), arquivo_caderno: nome, tipo: 'docx', total_paginas: 0,
      }).select('id').single()
      if (error) { erros.push(`${nome}: ${traduzirErro(error.message)}`); feitas += doArq.length; continue }
      let ok = 0
      // 3 em paralelo: rápido sem sobrecarregar o servidor
      for (let i = 0; i < doArq.length; i += 3) {
        await Promise.all(doArq.slice(i, i + 3).map(async (it) => {
          try {
            const serie = cat.conteudos.find((c) => c.id === it.conteudoId)?.serie ?? null
            await gravarQuestao(it, lido, data.id, semFonte, serie)
            it.selecionada = false; it.situacao = 'no_banco'; ok++
          } catch (e) { erros.push(`${nome}, questão ${it.q.numero}: ${traduzirErro((e as Error).message)}`) }
          feitas++
          setProgresso({ feitas, total: selecionadas.length, erros: [...erros] })
        }))
      }
      res.push({ arquivo: nome, importacao: data.id, n: ok })
    }
    setResultado(res)
    setMsg({ tipo: erros.length ? 'erro' : 'sucesso', texto: `${res.reduce((s, r) => s + r.n, 0)} questão(ões) importada(s)${erros.length ? `, ${erros.length} com erro` : ''}.` })
    forcar((x) => x + 1)
  }

  const paginas = Math.max(1, Math.ceil(visiveis.length / POR_PAGINA))
  const pag = visiveis.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA)
  const conteudosQuim = cat.conteudos.filter((c) => c.ativo)
  const marcarVisiveis = (v: boolean) => { visiveis.forEach((i) => { if (i.situacao === 'nova') i.selecionada = v }); forcar((x) => x + 1) }

  return (
    <>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Importar listas em Word</h1>
      <p className="mt-1 text-texto-suave">
        Lê as listas .docx (pasta <code>quimicapdf</code>), separa as questões, cita a instituição de origem, sugere o conteúdo e
        descarta repetidas. Tudo entra como <strong>rascunho privado</strong> para revisão.{' '}
        <Link to="/app/admin/importacao" className="font-semibold text-primaria underline">Importar PDF</Link>
      </p>

      <div className="cartao mt-6 flex flex-col gap-4">
        <div className="campo">
          <label htmlFor="sem-fonte" className="rotulo">Questões sem instituição de origem no arquivo</label>
          <select id="sem-fonte" className="entrada" value={semFonte} onChange={(e) => setSemFonte(e.target.value as SemFonte)}>
            <option value="autoral">Autorais (do professor): podem ir para estudantes depois de aprovadas</option>
            <option value="terceiros_interno">Origem desconhecida: só uso interno</option>
          </select>
          <p className="ajuda">
            Com instituição citada: ENEM → “{NOME_LICENCA.publica_oficial}”; vestibulares → “{NOME_LICENCA.citacao_fonte}”.
          </p>
        </div>
        <div className="campo">
          <label htmlFor="arqs" className="rotulo">Arquivos .docx (pode escolher vários)</label>
          <input id="arqs" type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple
            className="entrada" disabled={!!lendo || !!progresso && progresso.feitas < progresso.total}
            onChange={(e) => { void ler(e.target.files); e.target.value = '' }} />
        </div>
        {lendo && <p aria-live="polite" className="font-semibold">{lendo}</p>}
      </div>

      {msg && <div className="mt-4"><Alerta tipo={msg.tipo}>{msg.texto}</Alerta></div>}

      {resumo.length > 0 && (
        <section className="cartao mt-6 overflow-x-auto" aria-labelledby="resumo">
          <h2 id="resumo" className="text-lg font-bold">Resumo</h2>
          <table className="mt-3 w-full min-w-[640px] border-collapse text-left text-sm">
            <thead><tr className="border-b border-borda">
              <th className="py-1 pr-2">Arquivo</th><th className="py-1 pr-2">Questões</th><th className="py-1 pr-2">Objetivas</th>
              <th className="py-1 pr-2">Em imagem</th><th className="py-1 pr-2">Fora do formato</th><th className="py-1 pr-2">Repetidas</th>
              <th className="py-1 pr-2">Com gabarito</th><th className="py-1">Selecionadas</th>
            </tr></thead>
            <tbody>
              {resumo.map((r) => (
                <tr key={r.nome} className="border-b border-borda/60">
                  <td className="py-1 pr-2"><button type="button" className="text-left text-primaria underline" onClick={() => { setFiltroArq(r.nome); setPagina(0) }}>{r.nome}</button></td>
                  <td className="py-1 pr-2 tabular-nums">{r.total}</td><td className="py-1 pr-2 tabular-nums">{r.objetivas}</td>
                  <td className="py-1 pr-2 tabular-nums">{r.imagem}</td><td className="py-1 pr-2 tabular-nums">{r.fora}</td>
                  <td className="py-1 pr-2 tabular-nums">{r.repetidas}</td><td className="py-1 pr-2 tabular-nums">{r.gabarito}</td>
                  <td className="py-1 tabular-nums">{r.selecionadas}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-texto-suave">
            “Fora do formato”: discursivas, somatórias e trechos não reconhecidos. Ficam desmarcadas, mas você pode marcá-las para importar e completar à mão.
          </p>
        </section>
      )}

      {itens.length > 0 && (
        <section className="mt-6" aria-labelledby="revisao">
          <h2 id="revisao" className="text-lg font-bold">Conferir antes de importar</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="campo">
              <label htmlFor="f-arq" className="rotulo">Arquivo</label>
              <select id="f-arq" className="entrada" value={filtroArq} onChange={(e) => { setFiltroArq(e.target.value); setPagina(0) }}>
                <option value="">Todos</option>
                {[...arquivos.keys()].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="f-tipo" className="rotulo">Mostrar</label>
              <select id="f-tipo" className="entrada" value={filtroTipo} onChange={(e) => { setFiltroTipo(e.target.value as typeof filtroTipo); setPagina(0) }}>
                <option value="">Todas</option>
                <option value="selecionadas">Só as selecionadas</option>
                {Object.entries(NOME_TIPO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                <option value="repetidas">Repetidas / já no banco</option>
              </select>
            </div>
            <div className="flex items-end gap-2 lg:col-span-2">
              <button type="button" className="btn btn-secundario px-4 py-2" onClick={() => marcarVisiveis(true)}>Marcar as {visiveis.length} mostradas</button>
              <button type="button" className="btn btn-texto px-3 py-2 underline" onClick={() => marcarVisiveis(false)}>Desmarcar</button>
            </div>
          </div>

          <ul className="mt-4 flex flex-col gap-3">
            {pag.map((it) => {
              const lido = arquivos.get(it.arquivo)!
              const cls = classificar(it.q, semFonte)
              return (
                <li key={it.chave} className={`cartao flex flex-col gap-3 p-4 ${it.situacao !== 'nova' ? 'opacity-70' : ''}`}>
                  <div className="flex flex-wrap items-start gap-3">
                    <input type="checkbox" className="mt-1 h-5 w-5" checked={it.selecionada} disabled={it.situacao !== 'nova'}
                      aria-label={`Importar ${it.arquivo}, questão ${it.q.numero}`}
                      onChange={(e) => { it.selecionada = e.target.checked; forcar((x) => x + 1) }} />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{it.arquivo} · Questão {it.q.numero}</p>
                      <div className="mt-1 flex flex-wrap gap-2 text-xs font-bold">
                        <span className="rounded-full bg-superficie-2 px-2.5 py-1">{NOME_TIPO[it.q.tipo]}</span>
                        {it.situacao === 'repetida' && <span className="rounded-full bg-destaque/30 px-2.5 py-1">Repetida em outro arquivo</span>}
                        {it.situacao === 'no_banco' && <span className="rounded-full bg-sucesso/15 px-2.5 py-1 text-sucesso">Já está no banco</span>}
                        <span className="rounded-full bg-superficie-2 px-2.5 py-1">{NOME_ORIGEM[cls.origem]}{cls.fonte ? `: ${cls.fonte}` : ''}{cls.ano ? ` ${cls.ano}` : ''}</span>
                        <span className="rounded-full bg-superficie-2 px-2.5 py-1">{NOME_LICENCA[cls.licenca]}</span>
                        <span className={`rounded-full px-2.5 py-1 ${it.q.gabarito ? 'bg-sucesso/15 text-sucesso' : 'bg-erro/10 text-erro'}`}>
                          {it.q.gabarito ? `Gabarito ${it.q.gabarito}${it.q.gabaritoOrigem === 'cor' ? ' (pela cor)' : ''}` : 'Sem gabarito'}
                        </span>
                      </div>
                      {it.q.avisos.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm text-texto-suave">{it.q.avisos.map((a) => <li key={a}>{a}</li>)}</ul>}
                    </div>
                  </div>
                  {it.situacao === 'nova' && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="campo">
                        <label htmlFor={`d-${it.chave}`} className="rotulo">Disciplina</label>
                        <select id={`d-${it.chave}`} className="entrada" value={it.disciplinaId} onChange={(e) => { it.disciplinaId = Number(e.target.value); forcar((x) => x + 1) }}>
                          {cat.disciplinas.map((d) => <option key={d.id} value={d.id}>{d.nome}{d.ativa ? '' : ' (inativa)'}</option>)}
                        </select>
                      </div>
                      <div className="campo">
                        <label htmlFor={`c-${it.chave}`} className="rotulo">Conteúdo principal (sugestão)</label>
                        <select id={`c-${it.chave}`} className="entrada" value={it.conteudoId ?? ''} onChange={(e) => { it.conteudoId = e.target.value ? Number(e.target.value) : null; forcar((x) => x + 1) }}>
                          <option value="">— nenhum —</option>
                          {conteudosQuim.filter((c) => c.disciplina_id === it.disciplinaId).map((c) => <option key={c.id} value={c.id}>{c.nome} ({c.serie}º)</option>)}
                        </select>
                      </div>
                    </div>
                  )}
                  <details>
                    <summary className="cursor-pointer font-semibold text-primaria">Ver a questão como foi lida</summary>
                    <Previa it={it} lido={lido} />
                  </details>
                </li>
              )
            })}
          </ul>

          {paginas > 1 && (
            <nav aria-label="Paginação" className="mt-4 flex items-center justify-center gap-3">
              <button type="button" className="btn btn-secundario" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}>Anterior</button>
              <span className="text-sm">Página {pagina + 1} de {paginas}</span>
              <button type="button" className="btn btn-secundario" disabled={pagina + 1 >= paginas} onClick={() => setPagina((p) => p + 1)}>Próxima</button>
            </nav>
          )}

          <div className="sticky bottom-0 z-10 mt-6 flex flex-wrap items-center gap-3 border-t border-borda bg-fundo/95 py-4 backdrop-blur">
            <button type="button" className="btn btn-primario" disabled={!selecionadas.length || (!!progresso && progresso.feitas < progresso.total)} onClick={() => void importar()}>
              Importar {selecionadas.length} questão(ões)
            </button>
            {progresso && (
              <span aria-live="polite" className="text-sm font-semibold">
                {progresso.feitas < progresso.total ? `Importando ${progresso.feitas} de ${progresso.total}…` : `Concluído: ${progresso.total - progresso.erros.length} de ${progresso.total}.`}
              </span>
            )}
          </div>
          {progresso && progresso.erros.length > 0 && (
            <details className="mt-2"><summary className="cursor-pointer font-semibold text-erro">{progresso.erros.length} erro(s)</summary>
              <ul className="mt-2 list-disc pl-5 text-sm">{progresso.erros.slice(0, 100).map((e, i) => <li key={i}>{e}</li>)}</ul>
            </details>
          )}
          {resultado.length > 0 && (
            <div className="cartao mt-4">
              <h3 className="font-bold">Revisar as questões importadas</h3>
              <ul className="mt-2 flex flex-col gap-1">
                {resultado.map((r) => (
                  <li key={r.importacao}><Link to={`/app/questoes?importacao=${r.importacao}`} className="text-primaria underline">{r.arquivo}</Link> — {r.n} questão(ões)</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </>
  )
}

function Previa({ it, lido }: { it: ItemImport; lido: ArquivoLido }) {
  const partes = [it.q.contexto, it.q.enunciado].filter(Boolean).map((t) => previaComImagens(t, lido))
  const alts = (it.q.alternativas ?? []).map((t) => previaComImagens(t, lido))
  return (
    <div className="mt-3 flex flex-col gap-3 rounded-xl bg-superficie-2 p-3">
      {partes.map((p, i) => <TextoQuestao key={i} texto={p.texto} imagens={p.imagens} />)}
      {alts.length > 0 && (
        <ol className="flex flex-col gap-1">
          {alts.map((a, i) => (
            <li key={i} className="flex gap-2"><strong>{'ABCDE'[i]})</strong><span className="min-w-0 flex-1">{a.texto ? <TextoQuestao texto={a.texto} imagens={a.imagens} /> : <em className="text-texto-suave">(vazia)</em>}</span></li>
          ))}
        </ol>
      )}
    </div>
  )
}
